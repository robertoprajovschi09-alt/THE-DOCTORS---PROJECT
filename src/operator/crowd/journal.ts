import { duration } from '../../ui/romaniaTime.ts'
import { byId } from '../../adventures/quests.ts'
import {
  counts, excess, format, matchedInterest, origins, partyFor, percent, places, snapshot,
  target, zoneName, type Offer, type Scenario,
} from './model.ts'

export const categories = {
  scan:'Analiză', protected:'Excluderi', sent:'Invitații', accepted:'Plecări',
  declined:'Refuzuri', arrived:'Sosiri', target:'Rezultate',
}
export type Kind = keyof typeof categories
export type Entry = {
  at:number; kind:Kind; title:string; summary:string; detail:string
  group?:string; offer?:Offer
}
type Action = {at:number; kind:'sent'|'accepted'|'declined'|'arrived'; group:string; offer:Offer}

function actions(offers:Offer[]) {
  const events:Action[]=[]
  offers.forEach((offer,i)=>{
    // The three initial invitations share the blue profile numbers on the map.
    const number=offer.trip?.profile?origins.indexOf(offer.from)+1:i+1
    const group='#'+String(number).padStart(4,'0')
    events.push({at:offer.sent,kind:'sent',offer,group})
    events.push({at:offer.decision,kind:offer.trip?'accepted':'declined',offer,group})
    if(offer.trip)events.push({at:offer.trip.arrival,kind:'arrived',offer,group})
  })
  // Existing seat holds convert to arrivals before a new wave at the same second.
  return events.sort((a,b)=>a.at-b.at || Number(a.kind==='sent')-Number(b.kind==='sent'))
}

const seats=(n:number)=>n===1?'1 loc':n+' locuri'
const labels={sent:'Invitație',accepted:'Plecare',declined:'Refuz',arrived:'Sosire'}
function describe(action:Action, present:Record<string,number>, holds:Record<string,number>):Entry {
  const {kind,group,at,offer}=action
  const {station,from,trip,size}=offer
  const to=station.zone, profile=trip?.profile
  const before=present[to]+holds[to]
  const title=labels[kind]+' · '+(profile?.name??group)
  let summary=zoneName(from)+' → '+station.name
  let detail:string
  if(kind==='sent'){
    holds[to]+=size
    const match=profile&&matchedInterest(profile,station)
    const basis=match?'Interes din pașaport · '+match:profile?'Preferințe de quest și distanță':'Rotație între opririle cu locuri libere'
    const source=offer.method?({'n8n-ai':'n8n · AI','n8n-local':'n8n · reguli locale','workers-ai':'Workers AI',local:'Reguli locale'})[offer.method]:'Simulare locală'
    detail=source+' · '+basis+'. '+zoneName(from)+' la '+percent(present[from])+'. Cu rezervarea, '+zoneName(to)+' trece de la '+
      percent(before)+' la '+percent(before+size)+', sub pragul de '+percent(target)+'.'
  }else if(kind==='declined'){
    holds[to]-=size
    detail='Grupul rămâne la '+zoneName(from)+'. '+zoneName(to)+' are '+seats(holds[to])+(holds[to]===1?' rezervat':' rezervate')+' după refuz. Ocuparea nu se schimbă.'
  }else if(kind==='accepted' && trip){
    present[from]-=size
    const party=profile&&partyFor(trip)
    summary=station.name+' · '+trip.distance+' m · '+duration(trip.arrival-at)
    detail=zoneName(from)+' scade la '+percent(present[from])+'. Mers '+duration(trip.freeTime)+' + trafic '+
      duration(trip.arrival-at-trip.freeTime)+'. Rezervarea rămâne activă până la sosire.'+
      (party?' Pe traseu, opțional · '+party.name+' ('+party.load+'%).':'')
  }else{
    holds[to]-=size
    present[to]+=size
    summary=station.name+' · '+percent(present[to]-size)+' → '+percent(present[to])
    detail='Din '+zoneName(from)+'. '+present[to]+' persoane la '+zoneName(to)+' și '+seats(holds[to])+
      ' în rezervă. Sosirea înlocuiește rezervarea.'
  }
  return {...action,title,summary,detail}
}

// Replay the same decisions as the map exactly once. No inference, timers,
// random messages or additional API calls from the activity panel.
export function journal(sim:Scenario) {
  const present={...counts}
  const holds:Record<string,number>=Object.fromEntries(places.map(z=>[z.id,0]))
  const all:Entry[]=[], live:Entry[]=[]
  function highlight(entry:Entry) {
    all.push(entry)
    live.push(entry)
  }
  highlight({at:0,kind:'protected',title:'Center Stage · concert',summary:format(counts.stage)+' de spectatori · 0 invitații',
    detail:'Concert activ. Zona este exclusă de la invitații și din lista destinațiilor.'})
  highlight({at:0,kind:'scan',title:origins.length+' zone peste '+percent(target),summary:format(excess)+' de persoane de redistribuit',
    detail:origins.map(id=>zoneName(id)+' '+percent(counts[id])+' (−'+(counts[id]-target)+')').join(' · ')})
  const reached=new Set<string>()
  for(const action of actions(sim.offers)){
    const row=describe(action,present,holds)
    all.push(row)
    if(action.offer.trip?.profile)live.push(row)
    const {from}=action.offer
    if(action.kind==='accepted' && present[from]===target && !reached.has(from)){
      reached.add(from)
      highlight({at:action.at,kind:'target',title:zoneName(from)+' · țintă atinsă',
        summary:percent(counts[from])+' → '+percent(target)+' · '+(counts[from]-target)+' plecări',
        detail:'Zona a ajuns la '+target+' de vizitatori. Cei aflați pe drum au încă locuri rezervate.'})
    }
  }
  // One readable update per simulated minute at 30×, plus the individual
  // invitation/response/arrival history in the full journal.
  let previous=snapshot(sim,0)
  for(let at=60;at<sim.end;at+=60){
    const frame=snapshot(sim,at)
    const inbound=frame.arrived-previous.arrived
    const outbound=inbound+frame.transit-previous.transit
    const invites=frame.sent-previous.sent
    const busiest=places.filter(z=>!origins.includes(z.id))
      .map(z=>({...z,load:frame.present[z.id]+frame.reserved[z.id]}))
      .sort((a,b)=>b.load-a.load)[0]
    const active=origins.filter(id=>frame.present[id]>target)
    const focus=active.length?active[(at/60-1)%active.length]:undefined
    const title=focus?zoneName(focus)+' · '+percent(counts[focus])+' → '+percent(frame.present[focus]):
      inbound+' sosiri în ultimul minut'
    const summary=focus?(previous.present[focus]-frame.present[focus])+' plecări în ultimul minut · '+(frame.present[focus]-target)+' peste țintă':
      frame.transit+' pe traseu · '+frame.arrived+' sosiri în total'
    highlight({at,kind:'scan',title,summary,detail:'În toate zonele în ultimul minut · '+invites+' invitații, '+(frame.declined-previous.declined)+
      ' refuzuri, '+outbound+' plecări și '+inbound+' sosiri. Destinația cea mai solicitată cu rezervări incluse · '+busiest.name+' la '+percent(busiest.load)+'.'})
    previous=frame
  }
  const last=snapshot(sim,sim.end)
  const destinations=places.filter(z=>last.present[z.id]>z.initial)
  highlight({at:sim.end,kind:'target',title:last.arrived+' de persoane redistribuite',
    summary:reached.size+' zone la '+percent(target)+' · '+destinations.length+' destinații',
    detail:'Cea mai ocupată destinație a ajuns la '+percent(Math.max(...destinations.map(z=>last.present[z.id])))+
      '. '+format(last.declined)+' de persoane au refuzat. '+last.transit+' pe traseu.'})
  const chronological=(a:Entry,b:Entry)=>a.at-b.at
  return {all:all.sort(chronological),live:live.sort(chronological)}
}

export function through(entries:Entry[],time:number){
  let lo=0, hi=entries.length
  while(lo<hi){
    const mid=(lo+hi)>>>1
    if(entries[mid].at<=time)lo=mid+1
    else hi=mid
  }
  return lo
}

export const normalize=(text:string)=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
export function keywords(row:Entry){
  const o=row.offer
  return normalize([row.title,row.summary,row.group, o&&zoneName(o.from),o&&zoneName(o.station.zone),
    o?.station.name,o&&byId(o.station.quest)?.title].join(' '))
}
