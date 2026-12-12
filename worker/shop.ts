import type { DemoPerson } from '../src/demo/people.ts'
import { coinsFor, LEVELS } from '../src/passport/rules.ts'
import { itemFor } from '../src/shop/catalog.ts'
import type { Purchase } from '../src/passport/types.ts'

export class ShopError extends Error {}

export const shopSchema = [
  `CREATE TABLE IF NOT EXISTS shop_purchases (
    passport_hash TEXT NOT NULL,
    item_id TEXT NOT NULL,
    cost INTEGER NOT NULL CHECK (cost >= 0),
    code TEXT NOT NULL UNIQUE,
    earned_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
    used_at TEXT,
    PRIMARY KEY (passport_hash, item_id)
  )`,
]

export async function purchasesFor(db: D1Database, hash: string): Promise<Purchase[]> {
  const { results } = await db.prepare(`
    SELECT item_id AS id, code, cost, earned_at AS earnedAt, used_at AS usedAt
      FROM shop_purchases WHERE passport_hash = ? ORDER BY rowid DESC
  `).bind(hash).all<Purchase>()
  return results
}

export function spentCoins(purchases: Purchase[]) {
  return purchases.reduce((sum, item) => sum + item.cost, 0)
}

export async function shopAction(db: D1Database, hash: string, action: 'buy' | 'redeem', id: string, demo?: DemoPerson) {
  const item = itemFor(id)
  if (!item) throw new ShopError('Oferta nu există în această ediție.')
  if (action === 'redeem') {
    const change = await db.prepare(`
      UPDATE shop_purchases SET used_at = strftime('%Y-%m-%dT%H:%M:%SZ','now')
      WHERE passport_hash = ? AND item_id = ? AND used_at IS NULL
    `).bind(hash, id).run()
    if (change.meta.changes === 1) return 'Voucherul a fost folosit în demo.'
    if ((await purchasesFor(db, hash)).some(p => p.id === id)) return 'Voucherul a fost deja folosit.'
    throw new ShopError('Voucherul lipsește din pașaport.')
  }
  if (action !== 'buy') throw new ShopError('Acțiune necunoscută.')
  // Balance, eligibility and debit share one statement so concurrent requests cannot overspend.
  const code = 'DEMO-' + crypto.randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase()
  const initial = demo?.xp ?? 0
  const threshold = LEVELS[(item.minLevel ?? 1) - 1].xp
  const entered = await db.prepare(`
    INSERT INTO shop_purchases (passport_hash, item_id, cost, code)
    SELECT ?1, ?2, ?3, ?4
      WHERE ?6 + (SELECT COALESCE(SUM(coins),0) FROM quest_claims WHERE passport_hash = ?1)
          - (SELECT COALESCE(SUM(cost),0) FROM shop_purchases WHERE passport_hash = ?1) >= ?3
        AND ?7 + (SELECT COALESCE(SUM(xp),0) FROM quest_claims WHERE passport_hash = ?1) >= ?8
        AND (?5 IS NULL OR EXISTS(
          SELECT 1 FROM quest_claims WHERE passport_hash = ?1 AND quest_id = ?5
        ))
    ON CONFLICT (passport_hash, item_id) DO NOTHING
  `).bind(hash, id, item.cost, code, item.requires ?? null, coinsFor(initial), initial, threshold).run()
  if (entered.meta.changes === 1) return 'Voucher salvat în Profil → Vouchere.'
  if ((await purchasesFor(db, hash)).some(p => p.id === id)) return 'Ai primit deja acest voucher.'
  if (item.minLevel) throw new ShopError('Ai nevoie de nivelul ' + item.minLevel + ' pentru acest cadou.')
  if (item.requires) throw new ShopError('Termină mai întâi Taste the World.')
  throw new ShopError('Nu ai suficiente monede pentru această ofertă.')
}
