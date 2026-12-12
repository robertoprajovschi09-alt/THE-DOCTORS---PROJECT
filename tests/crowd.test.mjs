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

test('all dots share the map bounds, walkable lanes and the actual time of each trip', async () => {
  const {traffic} = await import('../src/operator/crowd/traffic.ts')
  const {operatorBox:box} = await import('../src/operator/mapScale.ts')
  const {walkingPath} = await import('../src/map/walk.ts')
  const {fixed,walkers} = traffic(sim)
  assert.equal(walkers.length, excess)
  assert.equal(fixed.reduce((total,z)=>total+z.points.length,0)+walkers.length,people)
  const inside = ([x,y])=>x>=box.x && x<=box.x+box.w && y>=box.y && y<=box.y+box.h
  const distance = ([x,y],[a,b])=>Math.hypot(x-a,y-b)
  const near = (p,[[x,y],[x2,y2]])=>{
    const dx=x2-x, dy=y2-y
    const t=Math.max(0,Math.min(1,((p[0]-x)*dx+(p[1]-y)*dy)/(dx*dx+dy*dy)))
    return distance(p,[x+t*dx,y+t*dy])<=5.001
  }
  const access = Object.fromEntries(places.map(z=>[z.id,places.flatMap(other=>{
    const path=walkingPath(z.id,other.id)
    return path.slice(1).map((b,i)=>[path[i],b])
  })]))
  for(const {id,points} of fixed) {
    assert.ok(points.every(inside))
    if(id==='stage'){
      assert.equal(points.length,4000)
      assert.ok(points.every(p=>distance(p,SPOTS.stage)<90))
    }else{
      assert.ok(points.every(p=>access[id].some(segment=>near(p,segment))))
    }
  }
  for(const {trip,at} of walkers){
    assert.ok(access[trip.from].some(segment=>near(at(0),segment)))
    assert.ok(access[trip.station.zone].some(segment=>near(at(sim.end),segment)))
    assert.deepEqual(at(trip.depart), SPOTS[trip.from])
    assert.deepEqual(at(trip.arrival), SPOTS[trip.station.zone])
    for(let t=trip.depart;t<trip.arrival;t+=5) {
      assert.ok(inside(at(t)))
      assert.ok(distance(at(t),position(trip,t))<=3.601)
    }
  }
  const t=11*60+1
  assert.equal(walkers.filter(w=>w.trip.depart<=t && w.trip.arrival>t).length,402)
  assert.equal(walkers.filter(w=>w.trip.arrival<=t).length,288)
})

test('the journal exposes only completed events and reconciles seats, groups and traffic on rewind', async () => {
  const {journal,through,keywords} = await import('../src/operator/crowd/journal.ts')
  const {all,live} = journal(sim)
  const groups = new Map()
  assert.ok(live.every(row=>all.includes(row)))
  assert.equal(live.filter(row=>row.kind==='protected').length,1)
  for(const event of all){
    if(!event.offer)continue
    const {group,offer,kind}=event
    if(!groups.has(group))groups.set(group,[])
    const events=groups.get(group)
    assert.ok(!events.length||events[0].offer===offer)
    events.push(event)
    assert.notEqual(offer.from,'stage')
    if(kind==='sent')assert.equal(event.at,offer.sent)
  }
  assert.equal(groups.size,sim.offers.length)
  for(const group of groups.values()){
    const {offer}=group[0]
    assert.deepEqual(group.map(e=>e.kind),offer.trip?['sent','accepted','arrived']:['sent','declined'])
    assert.equal(group[1].at,offer.decision)
    if(offer.trip)assert.equal(group[2].at,offer.trip.arrival)
  }
  for(const [i,t] of sim.featured.entries()){
    const key='#000'+(i+1)
    assert.equal(groups.get(key)[0].offer.trip,t)
    assert.ok(groups.get(key).every(e=>keywords(e).includes(key)))
  }
  assert.ok(keywords(groups.get('#0001')[0]).includes('secret planet'))
  assert.ok(keywords(groups.get('#0002')[0]).includes('terenul de baschet'))
  for(const t of [0,7.99,8,12,120,661,sim.end,0,360,610,606,1275]){
    const frame=snapshot(sim,t)
    const length=through(all,t)
    const history=all.slice(0,length)
    assert.ok(history.every(row=>row.at<=t))
    assert.ok(all.slice(length).every(row=>row.at>t))
    const total=kind=>history.filter(e=>e.kind===kind).reduce((n,e)=>n+e.offer.size,0)
    assert.equal(history.filter(e=>e.kind==='sent').length,frame.sent)
    assert.equal(total('accepted')-total('arrived'),frame.transit)
    assert.equal(total('declined'),frame.declined)
    assert.equal(total('arrived'),frame.arrived)
    assert.equal(total('sent')-total('arrived')-total('declined'),sum(frame.reserved))
  }
})
