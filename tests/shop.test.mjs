import { activate } from './quest-fixtures.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { getPlatformProxy } from 'wrangler'
import worker from '../worker/index.ts'
import { purchasesFor, shopAction, shopSchema, spentCoins } from '../worker/shop.ts'

test('Weekly Shop · monede, eligibilitate și folosire unică în D1', async t => {
  const { env, dispose } = await getPlatformProxy({ persist: false, remoteBindings: false })
  t.after(() => dispose())
  const db = env.PASAPORT_DB
  const base = await readFile(new URL('../migrations/0001_quest_claims.sql', import.meta.url), 'utf8')
  await db.batch([base, ...shopSchema].map(s => db.prepare(s)))
  const credit = (id, xp) => db.prepare(
    'INSERT INTO quest_claims (passport_hash,quest_id,xp,coins) VALUES (?, ?, ?, ?)',
  ).bind('a', id, xp, xp / 5).run()
  const buy = id => shopAction(db, 'a', 'buy', id)
  const list = () => purchasesFor(db, 'a')

  await assert.rejects(buy('unknown'), /nu există/)
  await assert.rejects(buy('sticker'), /suficiente monede/)
  await assert.rejects(buy('bunzo'), /Taste the World/)
  await credit('summer', 100)
  const simultaneous = await Promise.allSettled([buy('smoothie'), buy('fries')])
  assert.equal(simultaneous.filter(v => v.status === 'fulfilled').length, 1)
  const [first] = await list()
  assert.equal(first.cost, 20)
  assert.equal(first.usedAt, null)
  assert.match(first.code, /^DEMO-[0-9A-F]{12}$/)
  await Promise.all([buy(first.id), buy(first.id)])
  assert.deepEqual(await list(), [first])
  await assert.rejects(shopAction(db, 'b', 'redeem', first.id), /lipsește/)
  await Promise.all([1, 2].map(() => shopAction(db, 'a', 'redeem', first.id)))
  const [used] = await list()
  assert.ok(Number.isFinite(Date.parse(used.usedAt)))
  assert.equal(used.code, first.code)
  await assert.rejects(buy('sticker'), /suficiente monede/)

  await credit('taste', 200)
  await Promise.all([buy('bunzo'), buy('bunzo'), buy('sticker'), buy('sticker')])
  const vouchers = await list()
  assert.equal(vouchers.length, 3)
  assert.equal(spentCoins(vouchers), 30)
  assert.equal(vouchers.find(v => v.id === 'bunzo').cost, 0)
  assert.deepEqual(await purchasesFor(db, 'b'), [])
  const totals = await db.prepare('SELECT SUM(xp) AS xp, SUM(coins) AS coins FROM quest_claims').first()
  assert.deepEqual(totals, { xp: 300, coins: 60 })
})

test('API · un voucher cheltuiește o singură dată monede, XP-ul rămâne după reîncărcare', async t => {
  const { env, dispose } = await getPlatformProxy({ persist: false, remoteBindings: false })
  t.after(() => dispose())
  const get = cookie => worker.fetch(new Request('https://demo.test/api/passport', { headers: { cookie } }), env)
  const cookie = (await get('')).headers.get('set-cookie').split(';')[0]
  const act = body => worker.fetch(new Request('https://demo.test/api/action', {
    method: 'POST', headers: { cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }), env)
  const buy = { action: 'buy', id: 'sticker', cost: 0, coins: 9999 }
  assert.equal((await act(buy)).status, 400)
  const before = (await (await act(await activate(env.PASAPORT_DB,{available:false}))).json()).data
  assert.equal(before.coins, 10)
  const after = (await (await act(buy)).json()).data
  assert.deepEqual([after.coins, after.xp, after.level], [0, 50, 1])
  assert.equal(after.purchases[0].cost, 10)
  assert.equal((await act(buy)).status, 200)
  assert.equal((await act({ action: 'redeem', id: 'sticker' })).status, 200)
  const reloaded = (await (await get(cookie)).json()).data
  assert.deepEqual([reloaded.purchases.length, reloaded.coins, reloaded.xp], [1, 0, 50])
  assert.ok(reloaded.purchases[0].usedAt)
})
