import test from 'node:test'
import assert from 'node:assert/strict'
import { PEOPLE } from '../src/demo/people.ts'
import { SPOTS } from '../src/map/walk.ts'
import {
  counts, excess, origins, partyFor, people, pick, places, position, simulate,
  snapshot, stations, target, walk, zones,
} from '../src/operator/crowd/model.ts'

const sim = simulate()
const sum = record => Object.values(record).reduce((a,b) => a+b, 0)

test('10,000 participants include the three demo groups and 4,000 spectators with no invitations', () => {
  assert.equal(people, 10000)
  assert.equal(zones.length, 16)
  assert.equal(counts.stage, 4000)
  assert.equal(sim.offers.length, 5996)
  const invited = new Set()
  for (const {from, station, size, index} of sim.offers) {
    assert.ok(from !== 'stage' && station.zone !== 'stage' && station.zone !== from)
    assert.ok(index + size <= counts[from])
    for (let i=0; i<size; i++) {
      const key = from + ':' + (index+i)
      assert.ok(!invited.has(key))
      invited.add(key)
    }
  }
  assert.equal(invited.size, 6000)
  assert.equal(places.length, 15)
  assert.equal(stations.length, 20)
  for (const zone of places) {
    assert.ok(sim.offers.some(o => o.from === zone.id && o.station.cost === 'Gratuit'))
  }
})

test('invitations, departures, transit and arrivals conserve the crowd and reserve destinations', () => {
  const initial = snapshot(sim, 0)
  assert.equal(initial.sent, 3)
  assert.equal(initial.invited, 7)
  assert.equal(initial.transit, 0)
  assert.equal(sum(initial.reserved), 7)
  assert.deepEqual(initial.present, counts)
  for (let now=0; now<=sim.end; now++) {
    const frame = snapshot(sim, now)
    assert.equal(sum(frame.present) + frame.transit, 10000)
    assert.equal(frame.invited, frame.declined + frame.arrived + sum(frame.reserved))
    assert.equal(frame.present.stage, 4000)
    assert.equal(frame.reserved.stage, 0)
    for (const {id} of places) {
      if (origins.includes(id)) {
        assert.ok(frame.present[id] >= target)
        assert.equal(frame.reserved[id], 0)
      } else {
        assert.ok(frame.present[id] + frame.reserved[id] < target)
      }
    }
  }
})

test('exactly 690 people arrive at 12 quieter destinations using 16 different stops', () => {
  const end = snapshot(sim, sim.end)
  assert.equal(excess, 690)
  assert.equal(end.arrived, excess)
  assert.equal(end.transit, 0)
  assert.equal(sum(end.reserved), 0)
  assert.deepEqual(origins.map(id => end.present[id]), [500,500,500])
  assert.deepEqual(origins.map(id => counts[id] - end.present[id]), [480,150,60])
  assert.equal(new Set(sim.trips.map(t => t.station.id)).size, 16)
  assert.equal(new Set(sim.trips.map(t => t.station.zone)).size, 12)
  assert.equal(end.declined, 5310)
  assert.deepEqual(snapshot(sim,0).present, counts)
})

test('passport interests affect the choice, and all three featured parties lie on the walk', () => {
  assert.deepEqual(sim.featured.map(t => t.profile.id), PEOPLE.map(p => p.id))
  assert.deepEqual(sim.featured.map(t => t.station.id), ['museum', 'basket', 'sunset'])
  assert.deepEqual(sim.featured.map(t => t.size), [4,1,2])
  const family = PEOPLE[0]
  const changed = {...family,answers:{...family.answers,atractii:['Roata panoramică']}}
  assert.equal(pick(changed,'south',counts,new Set()).id, 'wheel')
  for (const trip of sim.featured) {
    assert.deepEqual(position(trip,0), SPOTS[trip.from])
    assert.deepEqual(position(trip,trip.arrival), SPOTS[trip.station.zone])
    assert.ok(partyFor(trip)?.load < 50)
    assert.equal(trip.station.cost, 'Gratuit')
    assert.ok(trip.arrival-trip.depart > trip.freeTime)
  }
})

test('walking time responds to congestion on shared segments, without changing route length', () => {
  const traffic = new Map()
  const quiet = Object.fromEntries(zones.map(z => [z.id,0]))
  const first = walk('south','museum',quiet,0,traffic,40)
  const second = walk('south','museum',quiet,0,traffic)
  const third = walk('south','museum',counts)
  assert.ok(second.arrival > first.arrival)
  assert.ok(third.arrival > first.arrival)
  assert.equal(second.distance, first.distance)
  assert.equal(third.distance, first.distance)
})

test('both Operator views use the original frame and heat bands, including decimal percentages', async () => {
  const { operatorBox, levels, levelFor } = await import('../src/operator/mapScale.ts')
  assert.deepEqual(operatorBox, {x:714, y:210, w:884, h:536})
  for (const { id } of zones) {
    const [x,y] = SPOTS[id]
    assert.ok(x >= operatorBox.x && x <= operatorBox.x + operatorBox.w)
    assert.ok(y >= operatorBox.y && y <= operatorBox.y + operatorBox.h)
  }
  assert.deepEqual([49.9,50,69.9,70,89.9,90,100].map(levelFor), [0,1,1,2,2,3,3])
  assert.equal(levels[levelFor(98)].name, 'Critic')
})
