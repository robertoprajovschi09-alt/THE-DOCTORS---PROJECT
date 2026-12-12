import test from 'node:test'
import assert from 'node:assert/strict'
import { byStation, ZONES } from '../src/adventures/quests.ts'
import { baselineFree } from '../src/adventures/traffic.ts'
import { PEOPLE } from '../src/demo/people.ts'
import { SPOTS } from '../src/map/walk.ts'
import { buildAlternatives, groupSize, matchingArtists, windowFor } from '../src/planner/itineraries.ts'

const [family, alex, couple] = PEOPLE
const minutes = time => time.split(':').reduce((prev, n) => prev * 60 + Number(n), 0)
const available = ZONES.map(z => ({ ...z, open: true, free: baselineFree(z) }))

test('trei trasee distincte pe profil, cu prețuri de grup, durate și pini reali', () => {
  for (const person of PEOPLE) {
    const answers = person.planner
    const plans = buildAlternatives(answers, person)
    assert.deepEqual(plans.map(p => p.variant), ['Economic', 'Echilibrat', 'Descoperire'])
    assert.equal(new Set(plans.map(p => p.stops.map(st => st.station).join())).size, 3)
    const { start, end } = windowFor(answers)
    for (const plan of plans) {
      assert.equal(plan.stops[0].place, person.restaurant)
      assert.equal(new Set(plan.stops.map(st => st.pin)).size, plan.stops.length)
      assert.equal(plan.total, plan.stops.reduce((n, st) => n + st.cost, 0))
      let time = start
      for (const stop of plan.stops) {
        assert.ok(minutes(stop.time) >= time)
        time = minutes(stop.time) + stop.duration
        assert.ok(time <= end)
        assert.ok(stop.pin in SPOTS)
        const point = byStation(stop.station)
        assert.equal(point.zone, stop.pin)
        if (point.quest !== 'secret') {
          const perPerson = point.cost === 'Gratuit' ? 0 : parseInt(point.cost, 10)
          assert.equal(stop.cost, perPerson * person.size)
        }
        if (person === family) assert.notEqual(point.quest, 'beat')
      }
    }
  }
  assert.equal(buildAlternatives(family.planner, family)[1].total, 4 * (32 + 45 + 30 + 20))
  assert.equal(buildAlternatives(couple.planner, couple)[2].total, 2 * (18 + 45 + 30 + 12))
  assert.deepEqual(buildAlternatives(alex.planner, alex)[1].stops.map(st => st.pin), ['crispo', 'court', 'zip', 'gaming'])
})

test('ocolim zonele închise și grupurile fără loc, fără a rezerva locuri', () => {
  const snapshot = available.map(z => z.id === 'bunzo' ? { ...z, free: 3 } : z.id === 'wheel' ? { ...z, open: false } : z)
  const before = structuredClone(snapshot)
  for (const p of buildAlternatives(family.planner, family, snapshot)) {
    assert.ok(p.avoided.includes('BUNZO') && p.avoided.includes('Roata panoramică'))
    assert.ok(!p.stops.some(st => ['bunzo', 'wheel'].includes(st.pin)))
    assert.equal(p.stops[0].pin, 'luno')
  }
  assert.deepEqual(before, snapshot)
  for (const p of buildAlternatives(alex.planner, alex, [])) assert.equal(p.stops.length, 0)
})

test('buget mic, interval scurt și decizii pentru un grup schimbat', () => {
  const answers = { ...alex.planner, budget: ['d'], time: ['d'], other: { time: '18:30 – 19:30', budget: '0 lei' } }
  for (const p of buildAlternatives(answers, alex)) {
    assert.equal(p.total, 0)
    assert.ok(p.stops.length)
    assert.equal(p.stops[0].time, '18:30')
    assert.ok(p.stops.every(st => minutes(st.time) + st.duration <= minutes('19:30')))
  }
  assert.equal(windowFor({ ...answers, other: { time: '24:99' } }), null)
  const withFamily = { ...alex.planner, company: ['b'], size: 5, budget: ['a'] }
  assert.equal(groupSize(alex, withFamily), 5)
  for (const p of buildAlternatives(withFamily, alex)) {
    assert.ok(p.total < 200)
    assert.ok(!p.stops.some(st => byStation(st.station).quest === 'beat'))
  }
})

test('artiștii apar numai la data lor în program, separat de opririle cu oră', () => {
  const events = person => matchingArtists(person.planner, person).map(e => e.id)
  assert.deepEqual(events(family), ['b3', 'b4'])
  assert.deepEqual(events(couple), ['b4'])
  assert.deepEqual(events(alex), ['b2'])
  assert.deepEqual(matchingArtists({ ...couple.planner, to: '2027-07-19' }, couple), [])
  assert.deepEqual(matchingArtists({ ...alex.planner, from: '2027-08-19', to: '2027-08-19' }, alex), [])
})

test('schimbarea preferințelor actualizează atât meniul cât și artiștii', () => {
  const visitor = { ...family, answers: { ...family.answers, mancare: ['Pizza'], artisti: ['Dariox'] } }
  assert.equal(buildAlternatives(visitor.planner, visitor)[1].stops[0].pin, 'luno')
  assert.deepEqual(matchingArtists(visitor.planner, visitor).map(e => e.id), ['b2'])
})

test('Alex începe fără plan și îl poate șterge fără să afecteze alt profil sau vizitatorul', async () => {
  const store = new Map([['nibiru.planner', 'vizitator'], ['nibiru.planner.familia_popescu', 'familie']])
  const originals = new Map(['localStorage', 'sessionStorage'].map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]))
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
      getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: key => store.delete(key),
    } })
    Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: () => alex.id } })
    const { makePlan, savePlan } = await import('../src/planner/storage.ts')
    const key = 'nibiru.planner.' + alex.id
    assert.equal(store.has(key), false)
    savePlan(makePlan(alex.planner, 'Descoperire'))
    assert.deepEqual(JSON.parse(store.get(key)), { answers: alex.planner, variant: 'Descoperire' })
    savePlan(null)
    assert.equal(store.has(key), false)
    assert.equal(store.get('nibiru.planner'), 'vizitator')
    assert.equal(store.get('nibiru.planner.familia_popescu'), 'familie')
  } finally {
    for (const [k, desc] of originals) {
      if (desc) Object.defineProperty(globalThis, k, desc)
      else Reflect.deleteProperty(globalThis, k)
    }
  }
})
