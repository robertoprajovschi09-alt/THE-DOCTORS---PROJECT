import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { getPlatformProxy } from 'wrangler'
import worker from '../worker/index.ts'

const empty = { xp: 0, coins: 0, level: 1, stamps: [], completed: false, earnedAt: null }
const promenadePath = '/api/quests/promenada/claim'
const code = { 'X-Quest-Code': 'promenada-p7x3k9' }
const json = { 'Content-Type': 'application/json; charset=utf-8' }

async function data(res) {
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('Cache-Control'), 'private, no-store')
  const result = await res.json()
  assert.equal(result.ok, true)
  return result.data
}

test('Pașaportul comun în D1', async t => {
  const { env, dispose } = await getPlatformProxy({ persist: false, remoteBindings: false })
  t.after(() => dispose())
  const schema = await readFile(new URL('../migrations/0001_quest_claims.sql', import.meta.url), 'utf8')
  await env.PASAPORT_DB.prepare(schema).run()
  const send = (path, method, headers = {}, body) =>
    worker.fetch(new Request('https://demo.test' + path, { method, headers, body }), env)
  const create = async () => {
    const first = await send('/api/passport', 'GET')
    assert.deepEqual(await data(first), empty)
    const cookie = first.headers.get('set-cookie')
    for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/api']) assert.ok(cookie.includes(flag))
    return cookie.split(';')[0]
  }
  const read = async Cookie => data(await send('/api/passport', 'GET', { Cookie }))
  const claim = async (Cookie, id, answer) => send('/api/quests/' + id + '/claim', 'POST',
    { Cookie, ...json }, JSON.stringify({ answer, xp: 99999, coins: 500, level: 999 }))

  await t.test('Promenada acordă o singură ștampilă la șase scanări simultane', async () => {
    const Cookie = await create()
    assert.equal((await send(promenadePath, 'GET')).status, 405)
    assert.equal((await send(promenadePath, 'POST', code)).status, 401)
    assert.equal((await send(promenadePath, 'POST', { Cookie, 'X-Quest-Code': 'wrong' })).status, 400)
    assert.equal((await send(promenadePath, 'POST', { Cookie, ...code, 'Sec-Fetch-Site': 'cross-site' })).status, 403)
    const scan = async () => data(await send(promenadePath, 'POST', { Cookie, ...code }))
    const scans = await Promise.all(Array.from({ length: 6 }, scan))
    assert.equal(scans.filter(item => item.awarded).length, 1)
    const { earnedAt } = scans[0]
    assert.ok(Number.isFinite(Date.parse(earnedAt)))
    const stamps = [{ id: 'promenada', earnedAt }]
    const total = { xp: 50, coins: 10, level: 1, stamps, completed: true, earnedAt }
    for (const item of scans) assert.deepEqual(item, { ...total, awarded: item.awarded })
    assert.deepEqual(await scan(), { ...total, awarded: false })
    assert.deepEqual(await read(Cookie), total)
    assert.notEqual(await create(), Cookie)
    const next = await data(await claim(Cookie, 'luno', 'LUNO27'))
    assert.deepEqual([next.xp, next.coins, next.level], [100, 20, 2])
    assert.equal(next.earnedAt, earnedAt)
    assert.equal(next.completed, true)
  })

  await t.test('Cele cinci misiuni folosesc un singur sold și ignoră sumele trimise de client', async () => {
    const Cookie = await create()
    const visits = [
      ['luno', 'LUNO27', 50], ['roata', ' Roata Panoramică ', 40], ['hype', 'demo-hype', 60],
      ['parola', ' orbita ', 50], ['quiz', '1', 30],
    ]
    const stamps = []
    let xp = 0
    for (const [id, answer, reward] of visits) {
      const wrong = await claim(Cookie, id, 'wrong')
      assert.equal(wrong.status, 400)
      assert.deepEqual(await wrong.json(), { ok: false, error: 'INVALID_ANSWER' })
      const scans = await Promise.all(Array.from({ length: 3 }, async () => data(await claim(Cookie, id, answer))))
      assert.equal(scans.filter(s => s.awarded).length, 1)
      xp += reward
      const { earnedAt } = scans[0].stamps.at(-1)
      assert.ok(Number.isFinite(Date.parse(earnedAt)))
      stamps.push({ id, earnedAt })
      const total = { ...empty, stamps, xp, coins: xp / 5, level: Math.floor(xp / 100) + 1 }
      for (const scan of scans) assert.deepEqual(scan, { ...total, awarded: scan.awarded })
      assert.deepEqual(await read(Cookie), total)
    }
    const final = await data(await send(promenadePath, 'POST', { Cookie, ...code }))
    const { earnedAt } = final
    stamps.push({ id: 'promenada', earnedAt })
    const expected = { xp: 280, coins: 56, level: 3, stamps, completed: true, earnedAt }
    assert.deepEqual(final, { ...expected, awarded: true })
    assert.deepEqual(await read(Cookie), expected)
    assert.deepEqual(await data(await claim(Cookie, 'roata', 'ochiul')), { ...expected, awarded: false })
    assert.deepEqual(await read(await create()), empty)
  })

  await t.test('Cererile nevalide nu modifică pașaportul', async () => {
    const Cookie = await create()
    const path = '/api/quests/luno/claim'
    const correct = JSON.stringify({ answer: 'LUNO27' })
    assert.equal((await send(path, 'GET')).status, 405)
    assert.equal((await send(path, 'POST', json, correct)).status, 401)
    assert.equal((await send(path, 'POST', { Cookie, ...json, 'Sec-Fetch-Site': 'cross-site' }, correct)).status, 403)
    assert.equal((await claim(Cookie, 'other', 'LUNO27')).status, 404)
    assert.equal((await claim(Cookie, 'constructor', 'LUNO27')).status, 404)
    assert.equal((await send(path, 'POST', { Cookie }, correct)).status, 400)
    for (const body of ['{', 'null', '{}', '[]', '{"answer":["LUNO27"]}', ' '.repeat(1024) + correct]) {
      assert.equal((await send(path, 'POST', { Cookie, ...json }, body)).status, 400)
    }
    assert.equal((await claim(Cookie, 'quiz', 1)).status, 400)
    assert.deepEqual(await read(Cookie), empty)
  })
})

test('Un incident D1 nu afișează un succes fals și nu returnează erori interne', async () => {
  const env = { PASAPORT_DB: { prepare: () => { throw new Error('D1 details') } } }
  const res = await worker.fetch(new Request('https://demo.test/api/passport'), env)
  assert.equal(res.status, 503)
  assert.deepEqual(await res.json(), { ok: false, error: 'STORAGE_UNAVAILABLE' })
})
