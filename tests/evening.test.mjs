import test from 'node:test'
import assert from 'node:assert/strict'
import { STATIONS, byStation } from '../src/adventures/quests.ts'
import { ADMISSION } from '../src/planner/plan.ts'
import {
  available, demoZones, example, finish, generatePlans, itemById, minutes,
  parseSuggestions, replacement, validInput,
} from '../src/planner/evening.ts'

const stations = plan => plan.stops.map(stop => stop.station)
const plansFor = input => generatePlans(input, available(input))
const withTwoSeats = demoZones.map(zone => zone.id === 'luno' ? { ...zone, free: 2 } : zone)

function checkPlans(input, plans) {
  assert.equal(validInput(input), true)
  assert.deepEqual(plans.map(p => p.variant), ['Economic', 'Echilibrat', 'Descoperire'])
  assert.equal(new Set(plans.map(p => stations(p).join())).size, 3)
  for (const plan of plans) {
    assert.equal(plan.stops[0].time, input.start)
    assert.equal(new Set(plan.stops.map(s => s.pin)).size, plan.stops.length)
    assert.equal(plan.total, plan.stops.reduce((sum, s) => sum + s.cost, 0))
    let earliest = minutes(input.start)
    for (const stop of plan.stops) {
      const source = byStation(stop.station)
      const price = ADMISSION[source.id] ?? (source.cost === 'Gratuit' ? 0 : parseInt(source.cost, 10))
      assert.equal(stop.pin, source.zone)
      assert.equal(stop.cost, price * input.size)
      assert.equal(stop.duration, itemById(source.id).duration)
      assert.ok(minutes(stop.time) >= earliest)
      const end = minutes(stop.time) + stop.duration
      assert.equal(minutes(finish(stop)), end)
      assert.ok(end <= minutes(input.end))
      earliest = end + 15
    }
  }
}

test('17–22, trei variante distincte pentru trei prieteni cu opriri din catalog', () => {
  const plans = plansFor(example)
  checkPlans(example, plans)
  const [economic, balanced, discovery] = plans
  assert.equal(economic.total, 75)
  assert.ok(economic.total < balanced.total && balanced.total < discovery.total)
  assert.deepEqual(balanced.stops.slice(0, 2).map(s => [s.time, s.place, s.cost]),
    [['17:00', 'Baschet', 0], ['18:00', 'LUNO', 75]])
})

test('produsele provin din meniul punctului de vânzare, inclusiv cele de la același stand', () => {
  for (const item of STATIONS.filter(s => s.quest === 'taste')) {
    const product = itemById(item.id)
    assert.equal(product.pin, item.zone)
    assert.equal(product.kind, item.step)
    assert.equal(product.what, item.name.split(' · ')[1])
    assert.equal(product.price, parseInt(item.cost, 10))
  }
  const input = { ...example, favorites: ['burger'] }
  assert.ok(stations(plansFor(input)[1]).includes('burger'))
})

test('traseele respectă ferestrele scurte, trecerea peste miezul nopții și mărimea grupului', () => {
  for (const change of [
    { start: '18:00', end: '19:30', size: 2, group: 'cuplu' },
    { end: '17:30', meal: false, size: 1, group: 'singur' },
    { start: '23:00', end: '02:00', size: 4 },
  ]) {
    const input = { ...example, ...change }
    checkPlans(input, plansFor(input))
  }
  assert.equal(minutes('00:00') - minutes('23:45'), 15)
  for (const plan of plansFor({ ...example, end: '17:30' })) {
    assert.equal(plan.stops.length, 0)
    assert.match(plan.tips.join(' '), /masă/)
  }
})

test('cu două locuri la LUNO, acceptarea CRISPO schimbă doar masa și adaugă 9 lei', () => {
  const plan = plansFor(example)[1]
  const before = structuredClone(plan)
  assert.equal(replacement(plan, 0, example, demoZones), null)
  const { index, reason, proposal } = replacement(plan, 1, example, withTwoSeats)
  assert.deepEqual(plan, before)
  assert.equal(index, 1)
  assert.match(reason, /LUNO.*2 locuri/)
  assert.equal(proposal.total, plan.total + 9)
  assert.deepEqual(proposal.stops, plan.stops.with(index, {
    ...plan.stops[index], station: 'chicken', pin: 'crispo', place: 'CRISPO', what: 'Crispy chicken', cost: 84,
  }))
  assert.equal(replacement(proposal, 1, example, withTwoSeats), null)
  assert.equal(replacement(plan, 2, example, withTwoSeats), null)
  const soldOut = withTwoSeats.map(z => ['crispo', 'bunzo'].includes(z.id) ? { ...z, open: false } : z)
  assert.equal(replacement(plan, 1, example, soldOut).proposal, null)
})

test('filtrele de grup, masă și capacitate se aplică înaintea recomandărilor', () => {
  const input = { ...example, group: 'familie', meal: false, favorites: ['zip', 'roller'] }
  const pool = available(input, withTwoSeats)
  assert.ok(pool.some(i => i.id === 'museum'))
  assert.ok(!pool.some(i => i.pin === 'luno' || i.kind === 'street' || ['roller', 'padel', 'zip'].includes(i.id)))
  assert.ok(!available({ ...example, group: 'singur', size: 1 }).some(i => i.id === 'padel'))
  for (const plan of generatePlans(input, pool)) {
    assert.ok(plan.stops.length && plan.stops.every(stop => pool.some(i => i.id === stop.station)))
  }
})

const response = {
  Economic: ['sunset', 'planet', 'sunset'],
  Echilibrat: ['gaming', 'chicken', 'fresh'],
  Descoperire: ['museum', 'burger', 'wheel'],
}

test('ordinea AI schimbă efectiv activitățile și mesele, cu prețuri și ore calculate local', () => {
  const pool = available(example)
  const ai = parseSuggestions(response, pool)
  assert.deepEqual(ai.Economic, ['sunset', 'planet'])
  const plans = generatePlans(example, pool, ai)
  checkPlans(example, plans)
  assert.deepEqual(plans.map(p => stations(p).slice(0, 2)), [
    ['sunset', 'pizza'], ['gaming', 'chicken'], ['museum', 'burger'],
  ])
  assert.notDeepEqual(plans.map(stations), plansFor(example).map(stations))
})

test('răspunsurile incomplete, inventate sau indisponibile sunt respinse, iar planurile locale rămân valabile', () => {
  const pool = available(example)
  for (const ids of [undefined, [], 'pizza', [null], ['pizza', 'inventat'], [{ id: 'pizza', price: 1 }], Array(15).fill('pizza')]) {
    assert.equal(parseSuggestions({ ...response, Echilibrat: ids }, pool), null)
  }
  for (const raw of [null, {}, 'invalid']) assert.equal(parseSuggestions(raw, pool), null)
  const filtered = available(example, withTwoSeats)
  const rejected = parseSuggestions(response, filtered) // fresh necesită LUNO
  assert.equal(rejected, null)
  checkPlans(example, generatePlans(example, filtered, rejected ?? undefined))
})

test('datele imposibile, grupurile și preferințele necunoscute nu intră în planificator', () => {
  for (const change of [
    { from: '2027-06-31' }, { to: '2027-07-18' }, { start: '17:60' }, { end: '03:15' },
    { end: '17:29' }, { size: 2.5 }, { group: 'cuplu' }, { group: 'altul' },
    { interests: [] }, { interests: ['necunoscut'] }, { favorites: ['meniu-inventat'] },
  ]) assert.equal(validInput({ ...example, ...change }), false)
})
