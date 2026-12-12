import test from 'node:test'
import assert from 'node:assert/strict'
import { EMPTY, buildPlan, nights } from '../src/planner/plan.ts'

const plan = patch => buildPlan({ ...EMPTY, ...patch })

test('bugetul nu e depășit', () => {
  const p = plan({ time: ['b'], budget: ['a'], wish: ['a'] })
  assert.ok(p.total <= 200 && p.stops.length > 0)
})

test('program lejer = mai puține opriri; descoperire = mai multe', () => {
  assert.equal(plan({ time: ['a'], budget: ['c'], avoid: ['c'] }).stops.length, 3)
  assert.equal(plan({ time: ['a'], budget: ['c'], wish: ['a'] }).stops.length, 5)
})

test('cu familia nu intră clubul, iar intervalul scris de mână dă ora de start', () => {
  const p = plan({ time: ['d'], other: { time: '21:30' }, budget: ['c'], company: ['b'] })
  assert.ok(!p.stops.some(s => s.place === 'Nibiru Arena'))
  assert.equal(p.stops[0].time, '21:30')
})

test('nopțile dintre venire și plecare', () => {
  assert.equal(nights('2027-07-15', '2027-07-18'), 3)
})
