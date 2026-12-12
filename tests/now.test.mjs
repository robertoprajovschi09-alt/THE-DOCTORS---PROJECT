import test from 'node:test'
import assert from 'node:assert/strict'
import { PEOPLE } from '../src/demo/people.ts'
import { QUESTS, ZONES } from '../src/adventures/quests.ts'
import { baselineFree } from '../src/adventures/traffic.ts'
import { nextMission, restaurantOffer } from '../src/visit/nowRules.ts'

const clock = Date.parse('2027-07-19T22:15:00Z') // 20 iulie în România
const [family, alex, couple] = PEOPLE
const fresh = () => ({
  stamps: [], steps: [], offer: null, purchases: [],
  zones: ZONES.map(z => ({ ...z, free: baselineFree(z), open: true })),
})

test('NOW arată misiuni și oferte distincte fără să facă rezervări', () => {
  const progress = fresh()
  for (const [person, quest, spot, item] of [
    [family, 'secret', 'museum', 'bunzo-duo'],
    [alex, 'beat', 'gaming', 'crispo'],
    [couple, 'summer', 'planet', 'smoothie'],
  ]) {
    const next = nextMission(person, progress, clock)
    assert.equal(next.to, '/adventures?quest=' + quest + '&spot=' + spot)
    assert.equal(restaurantOffer(person, progress).id, item)
  }
  assert.deepEqual(progress, fresh())
})

test('NOW verifică locurile pentru întregul grup și ocolește zonele închise sau critice', () => {
  const p = fresh()
  const museum = p.zones.find(z => z.id === 'museum')
  museum.free = 3
  assert.equal(nextMission(family, p, clock).point.id, 'brand')
  assert.equal(nextMission({ ...family, size: 2 }, { ...p, zones: [museum] }, clock).point.id, 'museum')
  p.zones = p.zones.map(z => ({ ...z, occupancy: 90, free: 8, reserved: 0 }))
  assert.equal(nextMission(family, p, clock).state, 'unavailable')
  assert.equal(restaurantOffer(family, p), undefined)
  p.zones = fresh().zones.map(z => ({ ...z, open: false }))
  assert.equal(nextMission(alex, p, clock).state, 'unavailable')
  assert.equal(restaurantOffer(alex, p), undefined)
})

test('O invitație activă are prioritate chiar când grupul a ocupat ultimele locuri', () => {
  const p = fresh()
  p.offer = { id: 'summer', station: 'sunset', size: 4, accepted: false, expires: clock + 1 }
  p.zones.find(z => z.id === 'beach').free = 0
  assert.equal(nextMission(family, p, clock).to, '/adventures')
  p.offer.accepted = true
  const mission = nextMission(family, p, clock)
  assert.equal(mission.offer.accepted, true)
  assert.equal(mission.zone.id, 'beach')
  assert.equal(nextMission(family, p, clock + 1).quest.id, 'secret')
})

test('NOW ține cont de etape, ștampile, cumpărături și ziua locală la fidelitate', () => {
  const p = fresh()
  p.steps = [{ id: 'secret', step: 'museum' }]
  p.purchases = [{ id: 'bunzo-duo' }]
  assert.equal(restaurantOffer(family, p), undefined)
  const mission = nextMission(family, p, clock)
  assert.equal(mission.point.id, 'brand')
  assert.equal(mission.count, 1)
  p.stamps = [{ id: 'secret' }]
  assert.notEqual(nextMission(family, p, clock).quest.id, 'secret')
  p.stamps = QUESTS.filter(q => q.id !== 'worlds')
  p.steps = [{ id: 'worlds', step: 'food', day: '2027-07-20' }]
  assert.equal(nextMission(family, p, clock).state, 'tomorrow')
  assert.equal(nextMission(family, p, clock + 86400000).quest.id, 'worlds')
  p.stamps = QUESTS
  assert.equal(nextMission(family, p, clock).state, 'complete')
})
