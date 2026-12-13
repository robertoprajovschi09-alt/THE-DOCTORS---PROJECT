import { STATIONS, ZONES, byStation, type Station } from '../../adventures/quests.ts'
import { PEOPLE, type DemoPerson } from '../../demo/people.ts'
import { SPOTS, walkingPath, type Point } from '../../map/walk.ts'

// All values are exclusive to the rehearsal. Production capacities stay in ZONES.
export const counts: Record<string, number> = {
  south:980, solia:650, neon:560, beach:260, wheel:320, museum:250, court:290,
  padel:360, rink:330, gaming:340, zip:320, bunzo:380, crispo:340, luno:310, marea:310, stage:4000,
}
export const origins = ['south','solia','neon']
export const capacity = 1000
export const target = capacity / 2
export const zones = ZONES.map(({id,name})=>({id,name,initial:counts[id]}))
export const zoneName = (id:string) => zones.find(z=>z.id===id)!.name
export const places = zones.filter(z=>z.id!=='stage')
export const stations = STATIONS.filter(s=>s.zone!=='stage')
export const people = Object.values(counts).reduce((a,b)=>a+b,0)
export const excess = origins.reduce((sum,id)=>sum+counts[id]-target,0)
export const format = (n:number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.')
export const percent = (n:number) => String(n/10).replace('.',',')+'%'
export const minute = (s:number) => Math.ceil(s/60)

type Lane = {point:Point; distance:number; nearby:string; key:string}
const network=new Map<string,Lane[]>()
function lanes(from:string,to:string){
  const key=from+'>'+to
  if(!network.has(key)){
    const path=walkingPath(from,to)
    const result=path.map((point,i)=>{
      const prev=path[i-1]??point
      const x=(prev[0]+point[0])/2, y=(prev[1]+point[1])/2
      const dist=(id:string)=>Math.hypot(SPOTS[id][0]-x,SPOTS[id][1]-y)
      const nearby=places.reduce((a,b)=>dist(a.id)<dist(b.id)?a:b).id
      return {point,distance:Math.hypot(point[0]-prev[0],point[1]-prev[1]),nearby,key:[String(prev),String(point)].sort().join('/')}
    })
    network.set(key,result)
  }
  return network.get(key)!
}

export type Trip = {
  from:string; station:Station; size:number; index:number; sent:number; depart:number; arrival:number
  path:Point[]; elapsed:number[]; freeTime:number; distance:number; delayed:number; profile?:DemoPerson
}
type Traffic = Map<string,{enter:number;exit:number;size:number}[]>
// One illustration unit is one simulated metre. The delay combines surrounding
// zone loads with people already walking on each shared segment (both directions).
export function walk(from:string,to:string,loads:Record<string,number>,start=0,traffic:Traffic=new Map(),size=1) {
  let total=0, distance=0, delayed=0
  const path:Point[]=[], elapsed:number[]=[]
  for(const lane of lanes(from,to)) {
    const enter=start+total
    const queue=traffic.get(lane.key)??[]
    const crossing=queue.reduce((sum,p)=>sum+(p.enter<=enter && p.exit>enter?p.size:0),0)
    const pressure=loads[lane.nearby]/capacity
    const factor=1+0.9*pressure**2+Math.min(.6,crossing/80)
    if(factor>=1.35)delayed+=lane.distance
    distance+=lane.distance
    total+=lane.distance/1.35*factor
    elapsed.push(total)
    path.push(lane.point)
    if(lane.distance>0){
      queue.push({enter,exit:start+total,size})
      traffic.set(lane.key,queue)
    }
  }
  return {path,elapsed,distance:Math.round(distance),freeTime:Math.ceil(distance/1.35),arrival:start+Math.ceil(total),delayed:Math.round(delayed)}
}

export function position(trip:Trip,now:number):Point {
  const age=now-trip.depart
  if(age<=0)return trip.path[0]
  const i=trip.elapsed.findIndex(t=>t>=age)
  if(i<1)return trip.path.at(-1)!
  const ratio=(age-trip.elapsed[i-1])/(trip.elapsed[i]-trip.elapsed[i-1])
  const [x,y]=trip.path[i-1], [xx,yy]=trip.path[i]
  return [x+(xx-x)*ratio,y+(yy-y)*ratio]
}

const interests: Record<string,string> = {museum:'Muzeul Planetelor',wheel:'Roata panoramică',basket:'Baschet',sunset:'Zone foto'}
export function matchedInterest(person:DemoPerson,station:Station) {
  return person.answers.atractii.find(answer=>answer===interests[station.id])
}
export const profileStops = Object.keys(interests)
export function pick(person:DemoPerson,from:string,projected:Record<string,number>,used:Set<string>) {
  const options=profileStops.map(id=>byStation(id)!).filter(s=>
    s.zone!==from && projected[s.zone]+person.size<target && !used.has(s.id))
  function score(s:Station){
    const rank=person.quests.indexOf(s.quest)
    return (rank===-1?0:3-rank)*12 + (matchedInterest(person,s)?45:0)
      - projected[s.zone]/30 - s.walk
  }
  return options.sort((a,b)=>score(b)-score(a))[0]
}

// Optional stops use fixed walkable points along the demo paths. No detour or ticket is required.
export const parties=[
  {name:'Orbit Garden',style:'DJ set · Pop & disco',point:[929,615] as Point,load:21},
  {name:'House Corner',style:'DJ set · House',point:[1111,420] as Point,load:24},
  {name:'Hype Lounge',style:'DJ set · Sunset house',point:[1367,620] as Point,load:18},
]
export function partyFor(trip:Trip) {
  return parties.find(p=>trip.path.some(([x,y])=>Math.hypot(x-p.point[0],y-p.point[1])<12))
}

export type DispatchPick = {stationId:string;source:'n8n-ai'|'n8n-local'|'workers-ai'|'local'}
export type Offer = {method?:DispatchPick['source'];from:string;station:Station;index:number;size:number;sent:number;decision:number;trip?:Trip}
export type Scenario = {offers:Offer[];trips:Trip[];featured:Trip[];end:number}
export function simulate(profiles=PEOPLE,picks:DispatchPick[]=[]):Scenario {
  const offers:Offer[]=[], trips:Trip[]=[], featured:Trip[]=[]
  const projected={...counts}, actual={...counts}
  const traffic:Traffic=new Map()
  const arrivals:Trip[]=[]
  const starts=new Set<string>()
  const stops=stations.filter(st=>counts[st.zone]<target)
  const pending: {from:string;index:number;size:number;sent:number;person?:DemoPerson;move:boolean}[]=[]
  for(const {id,initial} of places){
    const person=profiles[origins.indexOf(id)]
    const seats=person?.size??0
    if(person)pending.push({from:id,index:0,size:seats,sent:0,person,move:true})
    // Deterministic opt-ins spaced across the full wave. The remaining invitations
    // are declined. Never count an issued invitation as a departure.
    const extra=Math.max(0,initial-target-seats), n=initial-seats
    for(let i=0;i<n;i++){
      const move=Math.floor((i+1)*extra/n)>Math.floor(i*extra/n)
      pending.push({from:id,index:seats+i,size:1,sent:12+Math.floor(i*60/n)*10,move})
    }
  }
  pending.sort((a,b)=>a.sent-b.sent)
  const departing:Trip[]=[]
  // Batches are ten seconds apart. Each response arrives before the next batch.
  let last=-1
  const reserved:Record<string,number>={}
  for(const {from,index,size,sent,person,move} of pending){
    if(last!==sent){
      last=sent
      Object.assign(reserved,projected)
      for(const trip of departing)actual[trip.from]-=trip.size
      departing.length=0
      for(let i=arrivals.length-1;i>=0;i--){
        if(arrivals[i].arrival<=sent){
          actual[arrivals[i].station.zone]+=arrivals[i].size
          arrivals.splice(i,1)
        }
      }
    }
    const offset=(index*7+places.findIndex(z=>z.id===from)*11+Math.floor(sent/10))%stops.length
    const suggestion=person && picks[origins.indexOf(from)]
    const candidate=suggestion && profileStops.includes(suggestion.stationId) && byStation(suggestion.stationId)
    const preferred=candidate && !starts.has(candidate.id) && candidate.zone!==from && reserved[candidate.zone]+size<target ? candidate : undefined
    const station=person ? preferred??pick(person,from,reserved,starts)
      : stops.slice(offset).concat(stops.slice(0,offset)).find(s=>s.zone!==from && reserved[s.zone]+size<target)
    if(!station)throw new Error('Nu există o oprire disponibilă în simulare.')
    reserved[station.zone]+=size
    const decision=sent+(person?8:3+index%6)
    const offer:Offer={from,index,size,sent,decision,station,method:preferred?suggestion?.source:undefined}
    offers.push(offer)
    if(!move)continue
    projected[station.zone]+=size
    const trip:Trip={from,index,size,sent,depart:decision,station,profile:person,
      ...walk(from,station.zone,actual,decision,traffic,size)}
    offer.trip=trip
    trips.push(trip); arrivals.push(trip); departing.push(trip)
    if(person){featured.push(trip);starts.add(station.id)}
  }
  featured.sort((a,b)=>origins.indexOf(a.from)-origins.indexOf(b.from))
  return {offers,trips,featured,end:Math.max(...trips.map(t=>t.arrival))}
}
export function snapshot(sim:Scenario,now:number) {
  const present={...counts},reserved:Record<string,number>=Object.fromEntries(zones.map(z=>[z.id,0]))
  let sent=0,invited=0,transit=0,arrived=0,declined=0
  const walking:Trip[]=[]
  for(const offer of sim.offers){
    if(now<offer.sent)break
    sent++;invited+=offer.size
    const {trip,station,size,from}=offer
    if(now<offer.decision) reserved[station.zone]+=size
    else if(!trip)declined+=size
    else {
      present[from]-=size
      if(now<trip.arrival){reserved[station.zone]+=size;walking.push(trip);transit+=size}
      else {present[station.zone]+=size;arrived+=size}
    }
  }
  return {present,reserved,sent,invited,transit,arrived,declined,walking}
}
export type Frame = ReturnType<typeof snapshot>
