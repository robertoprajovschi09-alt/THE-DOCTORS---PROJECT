import test from 'node:test'
import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import { getPlatformProxy } from 'wrangler'
import { purchasesFor, shopAction, shopSchema, spentCoins } from '../worker/shop.ts'
import { PEOPLE } from '../src/demo/people.ts'
import { ITEMS, itemFor, locked, offersFor, unclaimedGifts, weekCountdown } from '../src/shop/catalog.ts'

const ids = items => items.map(item => item.id)

test('Weekly Shop · ID-urile și prețurile vechi rămân valabile, iar premiile noi sunt accesibile', async () => {
  const legacy = { bunzo: 0, sticker: 10, smoothie: 20, fries: 20, ice: 30, bracelet: 30, game: 80, family: 100, wheel: 100 }
  for (const [id, cost] of Object.entries(legacy)) assert.equal(itemFor(id).cost, cost)
  assert.equal(new Set(ids(ITEMS)).size, ITEMS.length)
  assert.ok(ITEMS.every(item => Number.isInteger(item.cost) && item.cost >= 0 && item.cost <= 200))
  assert.equal(itemFor('bunzo').requires, 'taste')
  assert.equal(itemFor('bunzo-duo').cost, 60)
  assert.deepEqual(ids(ITEMS.filter(item => item.brand === 'SOLIA')), ['smoothie'])
  assert.deepEqual(ids(ITEMS.filter(item => item.photo?.startsWith('shop-'))), ['bunzo-duo', 'crispo', 'luno', 'marea', 'smoothie'])
  for (const id of ['roata', 'arena', 'tricou']) assert.ok(itemFor(id).cost > 0)
  for (const { photo } of ITEMS) if (photo) await access(new URL('../public/media/' + photo + '.webp', import.meta.url))
})

test('Weekly Shop · fiecare profil are o pereche distinctă de recomandări, fără oferte dublate sau lipsă', () => {
  const expected = { familie: ['bunzo-duo', 'family'], singur: ['crispo', 'tricou'], cuplu: ['smoothie', 'roata'] }
  const plain = offersFor(null)
  assert.deepEqual(plain.featured, [])
  assert.deepEqual(plain.others, ITEMS.filter(item => item.cost))
  for (const person of PEOPLE) {
    const { featured, others } = offersFor(person)
    assert.equal(featured[0].brand, person.restaurant)
    assert.deepEqual(ids(featured), expected[person.kind])
    assert.deepEqual(ids([...featured, ...others]).sort(), ids(plain.others).sort())
  }
})

test('Vouchere · cadourile de nivel 5 și Taste the World sunt independente și apar în profil până la revendicare', () => {
  const before = { level: 4, stamps: [], purchases: [] }
  const max = { ...before, level: 5 }
  const taste = { ...before, stamps: [{ id: 'taste' }] }
  assert.equal(locked(before, itemFor('vip5')), true)
  assert.equal(locked(before, itemFor('bunzo-duo')), false)
  assert.deepEqual(ids(unclaimedGifts(before)), [])
  assert.deepEqual(ids(unclaimedGifts(max)), ['vip5'])
  assert.deepEqual(ids(unclaimedGifts(taste)), ['bunzo'])
  assert.deepEqual(ids(unclaimedGifts({ ...taste, level: 5, purchases: [{ id: 'bunzo-duo' }] })), ['vip5', 'bunzo'])
  assert.deepEqual(ids(unclaimedGifts({ ...taste, level: 5, purchases: [{ id: 'vip5', usedAt: '2026-12-10' }, { id: 'bunzo' }] })), [])
})

test('Weekly Shop · numărătoarea demonstrativă ajunge la următoarea zi de luni', () => {
  assert.equal(weekCountdown(new Date(2026, 11, 12, 10, 15)), '1z 13h 45m')
  assert.equal(weekCountdown(new Date(2026, 11, 13, 23, 59, 58)), '0z 00h 01m')
  assert.equal(weekCountdown(new Date(2026, 11, 14)), '7z 00h 00m')
})

test('D1 · soldul demo se debitează o singură dată, iar VIP cere nivelul 5 inclusiv la cererea directă', async t => {
  const { env, dispose } = await getPlatformProxy({ persist: false, remoteBindings: false })
  t.after(() => dispose())
  const db = env.PASAPORT_DB
  const base = await readFile(new URL('../migrations/0001_quest_claims.sql', import.meta.url), 'utf8')
  await db.batch([base, ...shopSchema].map(s => db.prepare(s)))
  const demo = PEOPLE.find(p => p.kind === 'cuplu')
  const buy = id => shopAction(db, 'couple', 'buy', id, demo)
  const credit = (id, xp) => db.prepare('INSERT INTO quest_claims (passport_hash,quest_id,xp,coins) VALUES (?, ?, ?, ?)')
    .bind('couple', id, xp, xp / 5).run()
  await Promise.all([buy('roata'), buy('roata')])
  await assert.rejects(buy('smoothie'), /suficiente monede/)
  await credit('worlds', 350)
  await assert.rejects(buy('vip5'), /nivelul 5/)
  await credit('promenada', 50)
  await Promise.all([buy('vip5'), buy('vip5'), buy('bunzo-duo')])
  await assert.rejects(buy('bunzo'), /Taste the World/)
  const purchases = await purchasesFor(db, 'couple')
  assert.deepEqual(ids(purchases).sort(), ['bunzo-duo', 'roata', 'vip5'])
  assert.equal(spentCoins(purchases), 180)
})
