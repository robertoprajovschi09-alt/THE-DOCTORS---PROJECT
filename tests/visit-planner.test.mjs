import test from 'node:test'
import assert from 'node:assert/strict'
import { DEMO_DATE, saveVisit, visitPerson } from '../src/visit/profile.ts'
import { groupLabel, plannerSteps, prefill, withGroup } from '../src/planner/visitPlan.ts'
import { buildAlternatives } from '../src/planner/itineraries.ts'
import { ZONES } from '../src/adventures/quests.ts'

const today = { when: 'acum', from: DEMO_DATE, to: DEMO_DATE }
const family = { ...today, group: 'familie', size: 5, interests: ['mancare'] }
const later = { group: 'prieteni', size: 3, interests: ['aventura'], when: 'decid', from: null, to: null }
const complete = visit => ({ ...prefill(visit), time: ['a'], budget: ['c'] })

test('Rămân doar ora și bugetul, plus perioada pentru vizitatorul indecis', () => {
  const dated = { ...family, when: 'date', to: '2027-07-22' }
  assert.deepEqual(plannerSteps(null), [0, 1, 2, 3, 4, 5])
  assert.deepEqual(plannerSteps(family), [1, 2])
  assert.deepEqual(plannerSteps(dated), [1, 2])
  assert.deepEqual(plannerSteps(later), [0, 1, 2])
  assert.equal(prefill(dated).to, dated.to)
  assert.equal(prefill(later).from, null)
  assert.equal(prefill(later).to, null)
  assert.deepEqual(prefill(later).wish, ['b'])
  assert.deepEqual(prefill(later).company, ['c'])
  assert.equal(groupLabel(prefill(family)), 'Familie · 5 persoane')
  assert.equal(groupLabel(withGroup(prefill(family), 'cuplu')), 'Cuplu · 2 persoane')
  assert.equal(withGroup(prefill(family), 'singur').size, 1)
})

test('Planul preia restaurantul, interesele și grupul vizitei și respectă locurile disponibile', () => {
  for (const [group, size, brand] of [['familie', 5, 'BUNZO'], ['cuplu', 2, 'SOLIA'], ['singur', 1, 'CRISPO'], ['prieteni', 3, 'LUNO']]) {
    const visit = { ...family, group, size }
    const person = visitPerson(visit)
    const request = complete(visit)
    const plans = buildAlternatives(request, person)
    assert.equal(plans.length, 3)
    assert.equal(plans[1].stops[0].place, brand)
    const saturated = ZONES.map(z => ({ ...z, open: true, free: z.name === brand ? size - 1 : z.capacity }))
    for (const p of buildAlternatives(request, person, saturated)) {
      assert.ok(p.avoided.includes(brand))
      assert.ok(!p.stops.some(s => s.place === brand))
      assert.ok(p.stops.every(s => s.cost % size === 0))
    }
  }
})

test('Un formular nou păstrează planul vechi, iar o variantă personalizată se redeschide separat', async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const store = new Map()
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
      getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: key => store.delete(key),
    } })
    const { currentPlan, savePlan, makePlan } = await import('../src/planner/storage.ts')
    savePlan(makePlan(complete(family)))
    const prior = store.get('nibiru.planner')
    assert.ok(prior)
    assert.ok(saveVisit(family))
    assert.equal(currentPlan(), null)
    savePlan(makePlan(complete(family), 'Economic'))
    assert.equal(currentPlan().variant, 'Economic')
    assert.equal(store.get('nibiru.planner'), prior)
    saveVisit(later)
    assert.equal(currentPlan(), null)
    saveVisit(family)
    assert.equal(currentPlan().variant, 'Economic')
    assert.equal(currentPlan().answers.size, 5)
    saveVisit(null)
    assert.equal(JSON.stringify(currentPlan()), prior)
  } finally {
    saveVisit(null)
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
})
