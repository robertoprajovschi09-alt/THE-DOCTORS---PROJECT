import { activate, signal } from './quest-fixtures.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { getPlatformProxy } from 'wrangler'
import { QUESTS, ZONES } from '../src/adventures/quests.ts'
import { band, baselineFree, loadPercent, preview, recommend } from '../src/adventures/traffic.ts'
import { activate as start, observe } from '../worker/questGate.ts'
import { ensureTables } from '../worker/db.ts'
import { snapshot } from '../worker/passport.ts'
import { decide, operator, reserve, switchRoom } from '../worker/zones.ts'

const zone = (id, occupancy, capacity = 100, reserved = 0) => ({
  id, occupancy, capacity, reserved, open: true,
  free: Math.max(0, baselineFree({ capacity, occupancy }) - reserved),
})
const fresh = () => ZONES.map(z => zone(z.id, z.occupancy, z.capacity))
const museum = report => report.zones.find(z => z.id === 'museum')

test('Pragurile hărții disting zonele închise de zonele fără locuri', () => {
  for (const [percent, expected] of [[0,'low'],[49,'low'],[50,'medium'],[69,'medium'],
    [70,'high'],[89,'high'],[90,'critical'],[100,'critical']]) {
    const z = zone('museum', percent)
    assert.equal(loadPercent(z), percent)
    assert.equal(band(z), expected)
  }
  const closed = { ...zone('museum', 25), open: false, free: 0 }
  assert.equal(loadPercent(closed), 25)
  assert.equal(band(closed), 'closed')
  assert.equal(preview([{ ...closed, free: 6 }], 'secret', 1), undefined)
})

test('Ocuparea pornește de la procentul simulat și include locurile rezervate o singură dată', () => {
  const base = zone('museum', 25, 30)
  assert.deepEqual([base.free, loadPercent(base)], [22, 25])
  const group = zone('museum', 25, 30, 3)
  assert.deepEqual([group.free, loadPercent(group)], [19, 35])
  assert.equal(loadPercent({ ...group, reserved: undefined }), 35)
  assert.equal(loadPercent(zone('museum', 25, 30, 22)), 100)
  assert.equal(loadPercent(zone('museum', 98, 30, 3)), 100)
  assert.equal(loadPercent(zone('museum', 97, 30)), 100)
})

test('Previzualizarea aplică regulile unui vizitator nou fără să consume locuri', () => {
  const zones = fresh()
  const p = { zones, steps: [], stamps: [] }
  for (const quest of QUESTS) {
    for (let size = 1; size <= 6; size++) {
      const offer = recommend(p, { action: 'offer', id: quest.id, size }, '2026-12-12', [])
      assert.ok(offer)
      assert.equal(preview(zones, quest.id, size), offer)
    }
  }
  assert.deepEqual(zones, fresh())
  assert.equal(preview(zones, 'secret', 0), undefined)
  assert.equal(preview(zones, 'secret', 7), undefined)
  assert.equal(preview(zones, 'secret', 2.5), undefined)
  assert.equal(preview(zones, 'secret', 1).id, 'museum')
  assert.equal(recommend(p, { action: 'offer', id: 'secret' }, '', ['museum']).id, 'brand')
})

test('O zonă roșie rămâne ultima opțiune automată chiar și cu bonus de preferință', () => {
  const zones = [zone('museum', 85, 100, 5), zone('wheel', 89)]
  const pick = (options = {}) => recommend(
    { zones, steps: [], stamps: [] },
    { action: 'offer', id: 'secret', interest: 'family', ...options }, '2026-12-12', [])
  assert.equal(pick().id, 'wheel')
  assert.equal(pick({ station: 'museum' }).id, 'museum')
  zones[1].open = false
  assert.equal(pick().id, 'museum')
  zones[0] = zone('museum', 85, 100, 13)
  assert.equal(pick({ size: 3 }), undefined)
  assert.equal(pick({ size: 2 }).id, 'museum')
  zones[0] = zone('museum', 100)
  assert.equal(pick({ station: 'museum' }), undefined)
})

test('D1 păstrează previzualizarea și oferta sincronizate la rezervare, expirare și închidere', async t => {
  const { env, dispose } = await getPlatformProxy({ persist: false, remoteBindings: false })
  t.after(() => dispose())
  const db = env.PASAPORT_DB
  await ensureTables(db)
  const host = { db, now: Date.parse('2026-07-14T12:00Z'), hash: 'operator', room: '' }
  const guest = { ...host, hash: 'vizitator' }
  const initial = await operator(host)
  await switchRoom(guest, initial.room)
  const init=await activate(db,{size:6},'south',guest.now)
  await start(guest,init.code,init.signal)
  await operator(host,{action:'capacity',zone:'solia',occupancy:29})
  const hold = async size => {
    const s=signal('south',{size,priorities:['secret']},guest.now)
    const w=await observe(guest,s,await snapshot(guest))
    assert.ok(w)
    const guess = preview((await operator(host)).zones, 'secret', size)
    await reserve(guest,w,await snapshot(guest))
    const result = await snapshot(guest)
    assert.equal(result.offer.station, guess.id)
    return result
  }
  const first = await hold(6)
  assert.equal(first.offer.station, 'museum')
  assert.equal(museum(first).reserved, 6)
  assert.equal(loadPercent(museum(first)), 45)
  const report = await operator(host)
  assert.equal(museum(report).reserved, 6)
  assert.equal(museum(report).free, 16)
  assert.equal(preview(report.zones, 'secret', 1).zone, 'solia')
  await decide(guest, true, first.offer.key,init.signal)
  assert.equal(museum(await operator(host)).reserved, 6)
  for(let i=1;i<=60;i++){
    guest.now=host.now+i*60000
    await observe(guest,signal('south',{size:6},guest.now),await snapshot(guest))
  }
  host.now += 3600001
  guest.now = host.now
  assert.equal(museum(await operator(host)).reserved, 0)
  assert.equal((await hold(2)).offer.station, 'museum')
  const closed = await operator(host, { action: 'opening', zone: 'museum', open: false })
  assert.equal(band(museum(closed)), 'closed')
  assert.equal(museum(closed).reserved, 0)
  assert.equal((await snapshot(guest)).offer, null)
  await operator(host,{action:'capacity',zone:'south',occupancy:95})
  await observe(guest,signal('south',{size:2},guest.now),await snapshot(guest))
  guest.now+=900001
  await observe(guest,signal('south',{size:2},guest.now),await snapshot(guest))
  guest.now+=20000
  assert.equal((await hold(2)).offer.station, 'brand')
})
