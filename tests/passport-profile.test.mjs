import { activate, signal } from './quest-fixtures.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { getPlatformProxy } from 'wrangler'
import worker from '../worker/index.ts'
import {
  exampleAnswers, fields, priorities, questions, readPreferences,
  readToday, savePreference, saveToday,
} from '../src/passport/experiences.ts'

function browser(t) {
  const values = new Map()
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  } })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
}

test('Experiences · toate răspunsurile sunt opționale, inclusiv preferința privată', t => {
  browser(t)
  assert.deepEqual(fields.map(k => questions[k].options.length), [6, 8, 10, 9, 2])
  assert.deepEqual(Object.values(readPreferences('.daria')).flat(), [])
  const profile = () => readPreferences('.mara', exampleAnswers.mara)
  assert.deepEqual(profile().group, ['Familie cu copii'])
  assert.deepEqual(profile().music, ['Pop / Mainstream'])
  assert.deepEqual(profile().interests, ['Gaming & Arcade'])
  assert.deepEqual(profile().smoking, [])
  assert.equal(savePreference('.mara', 'smoking', ['Nu']), true)
  assert.equal(savePreference('.mara', 'music', ['Rock / Alternative']), true)
  assert.deepEqual(profile().music, ['Rock / Alternative'])
  assert.deepEqual(profile().smoking, ['Nu'])
  assert.equal(savePreference('.mara', 'music', []), true)
  assert.deepEqual(profile().music, [])
  assert.equal(savePreference('.mara', 'group', ['VIP', 'Cuplu']), false)
  assert.deepEqual(profile().group, ['Familie cu copii'])
  assert.deepEqual(Object.values(readPreferences('.daria')).flat(), [])
  assert.deepEqual(Object.values(readPreferences('')).flat(), [])
})

test('Vizita păstrează mărimea confirmată și expiră la miezul nopții în România', t => {
  browser(t)
  for (const midnight of ['2027-07-19T21:00:00Z', '2026-12-12T22:00:00Z']) {
    const next = Date.parse(midnight), now = next - 1
    assert.equal(saveToday('.mara', null, { size: 2 }, now), true)
    assert.equal(saveToday('.mara', null, { group: 'Cuplu' }, now), true)
    assert.deepEqual(readToday('.mara', null, now), { group:'Cuplu', size:2 })
    assert.deepEqual(readToday('.daria', null, now), {})
    assert.deepEqual(readToday('.mara', null, next), {})
    assert.deepEqual(readPreferences('.mara', exampleAnswers.mara).group, ['Familie cu copii'])
  }
  assert.equal(saveToday('', null, { group:'VIP' }), true)
  assert.equal(readToday('').size, undefined)
  assert.equal(saveToday('', null, { size: 0 }), false)
})

test('Același pașaport demo la revenire, fără premii la emitere sau dublarea validării', async t => {
  const { env, dispose } = await getPlatformProxy({ persist: false, remoteBindings: false })
  t.after(() => dispose())
  const first = await worker.fetch(new Request('https://demo.test/api/passport'), env)
  const cookie = first.headers.get('set-cookie').split(';')[0]
  async function send(id, action, status = 200, guest = '') {
    const headers = { cookie, 'Content-Type':'application/json' }
    if (id) headers['X-Nibiru-Demo'] = id
    if (guest) headers['X-Nibiru-Guest'] = guest
    const response = await worker.fetch(new Request('https://demo.test/api/' + (action ? 'action' : 'passport'), {
      headers, method:action ? 'POST' : 'GET', body:JSON.stringify(action),
    }), env)
    const result = await response.json()
    assert.equal(response.status, status, result.error)
    return result.data
  }
  const a = await send('daria')
  assert.deepEqual([a.level, a.xp, a.coins, a.steps, a.stamps], [1, 0, 0, [], []])
  assert.deepEqual(await send('daria'), a)
  await send('daria', { action:'offer' }, 400)
  await send('daria',await activate(env.PASAPORT_DB,{size:0}),409)
  const scan=await activate(env.PASAPORT_DB,{available:false})
  const once = await send('daria', scan)
  const twice = await send('daria', scan)
  assert.deepEqual([twice.xp, twice.coins, twice.awarded, twice.stamps], [50, 10, [], once.stamps])
  assert.doesNotMatch(twice.message, /[șşs]tampil|stamps?/i)
  const mara = await send('mara')
  assert.deepEqual([mara.level, mara.xp, mara.coins, mara.stamps], [2, 250, 20, []])
  await send('mara', { action:'buy', id:'ice' }, 400)
  const family = priorities('Familie cu copii', ['Gaming & Arcade'])
  const couple = priorities('Cuplu', ['Gaming & Arcade'])
  const request=await activate(env.PASAPORT_DB,{size:2,priorities:family})
  await send('mara',request)
  const offer = (await send('mara',{action:'request',signal:request.signal})).offer
  assert.deepEqual([offer.id, offer.station, offer.size], ['secret', 'museum', 2])
  assert.equal((await send('mara', { action:'pulse',signal:signal('south',{size:2,priorities:couple}) })).offer.key, offer.key)
  await send('mara', { action:'release', offerId:offer.key })
  assert.equal((await send('mara', { action:'pulse',signal:signal('south',{size:2,priorities:couple}) })).offer, null)
  assert.equal((await send('daria')).xp, 50)
  assert.equal((await send(null)).xp, 0)
  await send(null, scan)
  assert.equal((await send(null, undefined, 200, crypto.randomUUID())).xp, 0)
  assert.equal((await send(null)).xp, 50)
})
