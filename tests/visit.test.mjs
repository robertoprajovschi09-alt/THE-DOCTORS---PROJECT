import { activate, signal } from './quest-fixtures.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { getPlatformProxy } from 'wrangler'
import worker from '../worker/index.ts'
import { DEMO_DATE, getVisit, isVisit, saveVisit, visitPerson } from '../src/visit/profile.ts'
import { eventsDuring } from '../src/planner/itineraries.ts'
import { nextMission, restaurantOffer } from '../src/visit/nowRules.ts'

const party = { group: 'prieteni', size: 3, interests: ['mancare','muzica'], when: 'acum', from: DEMO_DATE, to: DEMO_DATE }

test('Vizita validează componența grupului, interesele și perioada fără a presupune date lipsă', () => {
  const unknown = { ...party, when: 'decid', from: null, to: null }
  assert.equal(isVisit(unknown), true)
  assert.equal(isVisit(party), true)
  const future = { ...party, when: 'date', from: '2027-07-20', to: '2027-07-21' }
  assert.equal(isVisit(future), true)
  assert.deepEqual(eventsDuring(future).map(e => e.artist), ['Mada', 'Lunera', 'Nova D.'])
  assert.deepEqual(eventsDuring(unknown), [])
  assert.deepEqual(eventsDuring(party).map(e => e.artist), ['Dariox'])
  for (const bad of [null, {}, ...[{ group: 'altul' }, { size: 7 }, { group: 'cuplu' }, { size: 1.5 },
    { interests: ['muzica','muzica'] }, { interests: ['__proto__'] }, { interests: [] },
    { interests: ['muzica','mancare','aventura','relaxare'] }, { from: '2027-06-31' }, { from: '2027-07-23' },
    { when: 'acum' }, { when: 'decid' }, { to: '2028-07-21' }].map(x => ({ ...future, ...x }))]) {
    assert.equal(isVisit(bad), false)
  }
  saveVisit(party)
  assert.deepEqual(getVisit(), party)
  saveVisit({ ...party, group: 'cuplu' })
  assert.deepEqual(getVisit(), party)
  saveVisit(null)
  assert.equal(getVisit(), null)
})

test('Un vizitator personalizat rămâne titularul pașaportului inițial', () => {
  for (const [group, size, interest, quest] of [
    ['familie', 5, 'relaxare', 'secret'], ['prieteni', 3, 'mancare', 'taste'],
    ['singur', 1, 'aventura', 'beat'], ['cuplu', 2, 'muzica', 'summer'],
  ]) {
    const person = visitPerson({ ...party, group, size, interests: [interest] })
    assert.equal(person.id, 'visitor')
    assert.equal(person.size, size)
    assert.equal(person.quests[0], quest)
    assert.equal(person.xp, 0)
    assert.deepEqual(person.answers.artisti, [])
  }
})

test('Aceeași vizită la LUNO cu locuri și fără locuri. Doar cererea după activare rezervă în D1', async t => {
  const { env, dispose } = await getPlatformProxy({ persist: false, remoteBindings: false })
  t.after(() => dispose())
  const first = await worker.fetch(new Request('https://demo.test/api/passport'), env)
  const cookie = first.headers.get('set-cookie').split(';')[0]
  async function send(route, body, status = 200) {
    const response = await worker.fetch(new Request('https://demo.test/api/' + route, {
      method: body ? 'POST' : 'GET', headers: { cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }), env)
    const result = await response.json()
    assert.equal(response.status, status, result.error)
    return result.data
  }
  const { room } = await send('operator')
  const person = visitPerson(party)
  const joined = await send('action', { action: 'join', room })
  assert.equal(nextMission(person, joined, Date.now()).zone.id, 'luno')
  assert.equal(restaurantOffer(person, joined).id, 'luno')
  assert.equal((await send('operator')).zones.reduce((s, z) => s + z.reserved, 0), 0)
  const want = { action: 'offer', size: person.size, interest: 'profile', priorities: person.quests }
  await send('action', { ...want, priorities: 'summer' }, 400)
  await send('action', { ...want, priorities: ['invalid'] }, 400)
  await send('operator', { action: 'capacity', zone: 'luno', occupancy: 100 })
  await send('operator', { action: 'capacity', zone: 'marea', occupancy: 30 })
  const after = await send('passport')
  const suggestion = nextMission(person, after, Date.now())
  assert.notEqual(suggestion.zone.id, 'luno')
  assert.equal(restaurantOffer(person, after).brand.toLowerCase(), suggestion.zone.id)
  await send('action',want,400)
  const opts={size:3,priorities:person.quests,meal:true,budget:200}
  const arrival=await send('action',await activate(env.PASAPORT_DB,opts))
  assert.equal(arrival.offer,null)
  const booked=await send('action',{action:'request',signal:signal('south',opts)})
  const repeated=await send('action',{action:'pulse',signal:signal('south',opts)})
  assert.equal(repeated.offer.key,booked.offer.key)
  assert.deepEqual([booked.offer.station, booked.offer.size], [suggestion.point.id, 3])
  assert.equal(booked.xp, 50)
  const board = await send('operator')
  assert.equal(board.zones.find(z => z.id === suggestion.zone.id).reserved, 3)
  assert.equal(board.zones.find(z => z.id === 'luno').reserved, 0)
})
