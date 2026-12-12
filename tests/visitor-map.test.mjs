import test from 'node:test'
import assert from 'node:assert/strict'
import { romaniaTime, replayClock, duration } from '../src/ui/romaniaTime.ts'
import { STATIONS } from '../src/adventures/quests.ts'
import { screens } from '../src/adventures/venue.ts'
import { SPOTS, walkingPath } from '../src/map/walk.ts'
import { qrKind, hasQr, qrKeywords } from '../src/map/qrPoints.ts'

test('Bucharest shows 24-hour time with seconds across midnight and both DST transitions',()=>{
  assert.equal(romaniaTime(Date.parse('2026-12-12T22:00:05Z')),'00:00:05')
  assert.equal(romaniaTime(Date.parse('2026-07-14T17:01:09Z')),'20:01:09')
  for(const [date, before, after] of [
    ['2026-03-29','02:59:59','04:00:00'], ['2026-10-25','03:59:59','03:00:00'],
  ]){
    const show=replayClock(Date.parse(date+'T00:59:59Z'))
    assert.equal(show(0),before)
    assert.equal(show(1),after)
    assert.equal(show(0.99),before)
  }
})

test('the replay and log share an epoch on scrub and keep journey durations separate',()=>{
  const show=replayClock(Date.parse('2026-12-12T21:59:52Z'))
  assert.equal(show(8),'00:00:00')
  assert.equal(show(661),'00:10:53')
  assert.equal(show(8),'00:00:00')
  assert.equal(show(0),'23:59:52')
  assert.equal(duration(352),'5 min 52 s')
  assert.equal(duration(60),'1 min')
  assert.equal(duration(7),'7 s')
})

test('map filters only expose the actual activation screens and real validation stops',()=>{
  const ids=Object.keys(SPOTS)
  const destinations=[...new Set(STATIONS.map(s=>s.zone))]
  assert.deepEqual(ids.filter(id=>hasQr(id,'start')).sort(),[...screens].sort())
  assert.deepEqual(ids.filter(id=>hasQr(id,'quest')).sort(),destinations.sort())
  assert.equal(qrKind('stage','start'),undefined)
  assert.equal(qrKind('parking'),undefined)
  assert.equal(qrKind('museum','start'),undefined)
  assert.match(qrKeywords('museum'),/validare/)
  for(const zone of screens){
    assert.equal(qrKind(zone),'start')
    assert.equal(qrKind(zone,'start'),'start')
    assert.equal(qrKind(zone,'quest'),'quest')
    assert.equal(qrKind(zone,undefined,zone),'quest')
    assert.match(qrKeywords(zone),/activare/)
    for(const to of destinations){
      if(to!==zone)assert.ok(walkingPath(zone,to).length>1)
    }
  }
})
