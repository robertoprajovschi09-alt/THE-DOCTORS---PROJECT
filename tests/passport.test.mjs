import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { getPlatformProxy } from 'wrangler'
import worker from '../worker/index.ts'

test('Promenada awards one stamp per anonymous passport, even during concurrent scans', async t => {
  const { env, dispose } = await getPlatformProxy({ persist: false, remoteBindings: false })
  t.after(() => dispose())
  const schema = await readFile(new URL('../migrations/0001_quest_claims.sql', import.meta.url), 'utf8')
  await env.PASAPORT_DB.prepare(schema).run()
  const send = (path, method, headers = {}) =>
    worker.fetch(new Request('https://demo.test' + path, { method, headers }), env)
  const claimPath = '/api/quests/promenada/claim'
  const code = { 'X-Quest-Code': 'promenada-p7x3k9' }
  const first = await send('/api/passport', 'GET')
  assert.equal(first.status, 200)
  const empty = { xp: 0, coins: 0, completed: false, earnedAt: null }
  assert.deepEqual((await first.json()).data, empty)
  const setCookie = first.headers.get('set-cookie')
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/api']) assert.ok(setCookie.includes(flag))
  const Cookie = setCookie.split(';')[0]
  assert.equal((await send(claimPath, 'GET')).status, 405)
  assert.equal((await send(claimPath, 'POST', code)).status, 401)
  assert.equal((await send(claimPath, 'POST', { Cookie, 'X-Quest-Code': 'wrong' })).status, 400)
  assert.equal((await send(claimPath, 'POST', { Cookie, ...code, 'Sec-Fetch-Site': 'cross-site' })).status, 403)

  const scan = async () => {
    const res = await send(claimPath, 'POST', { Cookie, ...code })
    assert.equal(res.status, 200)
    return (await res.json()).data
  }
  const scans = await Promise.all(Array.from({ length: 6 }, scan))
  assert.equal(scans.filter(item => item.awarded).length, 1)
  const { earnedAt } = scans[0]
  assert.ok(Number.isFinite(Date.parse(earnedAt)))
  const total = { xp: 50, coins: 10, completed: true, earnedAt }
  for (const item of scans) assert.deepEqual(item, { ...total, awarded: item.awarded })
  assert.deepEqual(await scan(), { ...total, awarded: false })
  const reload = await send('/api/passport', 'GET', { Cookie })
  assert.deepEqual((await reload.json()).data, total)
  const other = await send('/api/passport', 'GET')
  assert.deepEqual((await other.json()).data, empty)
  assert.notEqual(other.headers.get('set-cookie').split(';')[0], Cookie)
})
