import test from 'node:test'
import assert from 'node:assert/strict'
import { PLACES, keywords, normalize, findPlace } from '../src/map/directory.ts'
import { ZONES, STATIONS } from '../src/adventures/quests.ts'
import { SPOTS, walkingPath } from '../src/map/walk.ts'

const ids = Object.keys(SPOTS)
const length = path => path.slice(1).reduce((sum, [x, y], i) =>
  sum + Math.hypot(path[i][0] - x, path[i][1] - y), 0)

test('Harta include toate zonele din radar și conectează punctele în ambele sensuri', () => {
  for (const zone of ZONES) assert.ok(SPOTS[zone.id], zone.name)
  for (const a of ids) {
    for (const b of ids) {
      if (a === b) continue
      const route = walkingPath(a, b)
      assert.deepEqual(route[0], SPOTS[a], a)
      assert.deepEqual(route.at(-1), SPOTS[b], b)
      assert.equal(new Set(route.map(String)).size, route.length)
      assert.ok(route.every(([x, y]) => x >= 0 && x <= 1741 && y >= 0 && y <= 913))
      assert.ok(Math.abs(length(route) - length(walkingPath(b, a))) < 1e-6)
    }
  }
})

test('Traseele folosesc porțile de acces și nu traversează alte clădiri', () => {
  const venues = new Set(ids.filter(id => id !== 'gateWest' && id !== 'gateEast').map(id => String(SPOTS[id])))
  for (const from of ['parking', 'bus', 'station', 'camping']) {
    for (const { id } of ZONES) {
      const route = walkingPath(from, id)
      assert.ok(route.some(pt => String(pt) === String(SPOTS.gateWest)))
      assert.ok(route.slice(1, -1).every(pt => !venues.has(String(pt))))
    }
  }
  assert.ok(length(walkingPath('gateEast', 'hype')) < length(walkingPath('gateWest', 'hype')))
  assert.ok(length(walkingPath('gateWest', 'beraria')) < length(walkingPath('gateEast', 'beraria')))
})

test('Puncte necunoscute sau identice nu creează trasee fictive', () => {
  for (const id of ['museum', '', 'unknown', '__proto__', 'constructor']) {
    assert.deepEqual(walkingPath('museum', id), [])
    assert.deepEqual(walkingPath(id, 'museum'), [])
  }
})

test('Fiecare locație are un punct unic și fiecare probă are o destinație căutabilă', () => {
  assert.deepEqual(PLACES.map(p => p.id).sort(), [...ids].sort())
  for (const station of STATIONS) {
    const place = findPlace(station.zone)
    assert.ok(place, station.name)
    assert.ok(keywords(place).includes(normalize(station.name)))
  }
  assert.ok(keywords(findPlace('beraria')).includes('beraria'))
  assert.ok(keywords(findPlace('museum')).includes('secret planet'))
})
