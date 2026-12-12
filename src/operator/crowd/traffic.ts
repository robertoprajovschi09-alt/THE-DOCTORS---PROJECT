import { SPOTS, walkingPath, type Point } from '../../map/walk.ts'
import { places, position, zones, type Scenario } from './model.ts'

// Distances and positions are in the illustration's own coordinate system.
// Use the same pedestrian graph as the route planner, including venue entrances.
type Segment = { a:Point; dx:number; dy:number; start:number; end:number; previous?:Segment }
function approaches(zone:string) {
  const segments = new Map<string,Segment>()
  const radius = zone==='south' ? 100 : 80
  for (const other of places) {
    const path = walkingPath(zone, other.id)
    let start = 0, previous:Segment|undefined
    for (let i=1; i<path.length && start<radius; i++) {
      const a=path[i-1], b=path[i]
      const length = Math.hypot(b[0]-a[0], b[1]-a[1])
      const end = Math.min(start+length, radius)
      previous={a, dx:(b[0]-a[0])/length, dy:(b[1]-a[1])/length, start, end, previous}
      segments.set(a+'/'+b,previous)
      start += length
    }
  }
  return [...segments.values()]
}

// Sample a point uniformly by accessible length. Save the approach back to
// the pin so joining and leaving a route never teleports a dot across the map.
function sample(zone:string, segments:Segment[], random:()=>number) {
  let offset = random()*segments.reduce((n,s)=>n+s.end-s.start,0)
  let segment = segments[0]
  for (const s of segments) {
    segment=s
    if (offset<s.end-s.start) break
    offset-=s.end-s.start
  }
  const distance=segment.start+offset
  const side=(random()-.5)*10
  return (range:number):Point=>{
    const d=Math.min(distance,Math.max(0,range))
    if(!d)return SPOTS[zone]
    let s=segment
    while(d<s.start && s.previous)s=s.previous
    const shift=side*Math.min(1,(d-s.start)/5,(s.end-d)/5)
    return [s.a[0]+s.dx*(d-s.start)-s.dy*shift, s.a[1]+s.dy*(d-s.start)+s.dx*shift]
  }
}

function audience(random:()=>number):Point {
  // Spectators occupy the fan area facing Center Stage, off the through lanes.
  const [x,y]=SPOTS.stage
  const angle=random()*2*Math.PI, radius=Math.sqrt(random())
  const u=Math.cos(angle)*radius*70, v=Math.sin(angle)*radius*32
  return [x-10+u*.88-v*.47,y+12+u*.47+v*.88]
}

export function traffic(sim:Scenario) {
  let seed=812
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const paths=Object.fromEntries(places.map(z=>[z.id,approaches(z.id)]))
  const movers=new Set(sim.trips.flatMap(t=>Array.from({length:t.size},(_,i)=>t.from+':'+(t.index+i))))
  const fixed=zones.map(({id,initial})=>{
    const points:Point[]=[]
    for(let i=0;i<initial;i++){
      if(movers.has(id+':'+i))continue
      points.push(id==='stage'?audience(random):sample(id,paths[id],random)(Infinity))
    }
    return {id,points}
  })
  const walkers=sim.trips.flatMap(trip=>Array.from({length:trip.size},()=>{
    const start=sample(trip.from,paths[trip.from],random)
    const end=sample(trip.station.zone,paths[trip.station.zone],random)
    const angle=random()*Math.PI*2, radius=Math.sqrt(random())*3.6
    function at(t:number):Point {
      if(t<trip.depart)return start((trip.depart-t)*1.1)
      if(t>=trip.arrival)return end((t-trip.arrival)*1.1)
      const [x,y]=position(trip,t)
      const r=radius*Math.min(1,(t-trip.depart)/5,(trip.arrival-t)/5)
      return [x+Math.cos(angle)*r,y+Math.sin(angle)*r]
    }
    return {trip,at}
  }))
  return {fixed,walkers}
}
