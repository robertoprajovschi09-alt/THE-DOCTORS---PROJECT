import { memo, useMemo } from 'react'
import { Music2, QrCode } from 'lucide-react'
import { OperatorDrawing } from '../Presentation'
import { operatorBox as whole } from '../mapScale'
import { SPOTS, walkingPath, type Point } from '../../map/walk'
import { capacity, origins, partyFor, position, zones, type Frame, type Scenario, type Trip } from './model'
import type { Entry } from './journal'
import { traffic } from './traffic'
import s from './Crowd.module.css'

type Box = {x:number;y:number;w:number;h:number}
const tag:Record<string,string>={south:'Promenada Sud',solia:'SOLIA',neon:'Neon Universe'}
const labels:Record<string,Point>={
  south:[895,505],solia:[1195,494],neon:[1172,697],stage:[1438,315],
  court:[1011,354], padel:[1112,354], museum:[1012,608],
}
const pointStyle=([x,y]:Point,box:Box)=>({left:100*(x-box.x)/box.w+'%',top:100*(y-box.y)/box.h+'%'})
function focus(trip:Trip):Box {
  const x=trip.path.map(p=>p[0]),y=trip.path.map(p=>p[1])
  const w=Math.max(...x)-Math.min(...x),h=Math.max(...y)-Math.min(...y)
  return {x:Math.min(...x)-110,y:Math.min(...y)-88,w:w+220,h:h+176}
}

// A short, round-capped SVG stroke is one person. Keep the 9,310 stationary
// points in cached paths and the walkers in the very same SVG as the terrain.
const dot=([x,y]:Point)=>'M'+x.toFixed(1)+' '+y.toFixed(1)+'h.1'
type Traffic=ReturnType<typeof traffic>
const Still=memo(function Still({fixed}:{fixed:Traffic['fixed']}){
  return <>{fixed.map(({id,points})=>
    <path key={id} data-zone={id} d={points.map(dot).join('')} stroke={id==='stage'?'#401c67':'#165443'}
      strokeWidth={id==='stage'?1.25:1.75} opacity={id==='stage'?.52:.59}/>
  )}</>
})
function Dots({sim,time}:{sim:Scenario;time:number}){
  const {fixed,walkers}=useMemo(()=>traffic(sim),[sim])
  let waiting='', walking='', arrived=''
  for(const {trip,at} of walkers){
    const point=dot(at(time))
    if(time<trip.depart)waiting+=point
    else if(time<trip.arrival)walking+=point
    else arrived+=point
  }
  return <g aria-hidden="true" pointerEvents="none" fill="none" strokeLinecap="round">
    <Still fixed={fixed}/>
    <path data-people="waiting" d={waiting} stroke="#8f301b" strokeWidth="2" opacity=".72"/>
    <path data-people="arrived" d={arrived} stroke="#036b4a" strokeWidth="2" opacity=".8"/>
    <path d={walking} stroke="#fff" strokeWidth="4.6" opacity=".85"/>
    <path data-people="walking" d={walking} stroke="#5425ac" strokeWidth="3.1"/>
  </g>
}

function Inspected({entry,time}:{entry:Entry;time:number}) {
  const {offer,kind}=entry
  if(!offer)return null
  const {from,station,trip}=offer
  const route=kind==='declined'?[]:walkingPath(from,station.zone)
  const [x,y]=trip&&kind!=='sent'?position(trip,time):SPOTS[from]
  const [a,b]=SPOTS[station.zone]
  const radius=kind==='sent'||kind==='declined'||(trip&&time<=trip.depart)?39:
    trip&&time>=trip.arrival?26:8
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round" pointerEvents="none">
    {route.length>0&&<>
      <polyline points={route.join(' ')} stroke="white" strokeWidth="9"/>
      <polyline points={route.join(' ')} stroke="#4129bb" strokeWidth="5" strokeDasharray={kind==='sent'?'5 7':undefined}/>
      <circle cx={a} cy={b} r="21" stroke="#4129bb" strokeWidth="4"/>
    </>}
    <circle cx={x} cy={y} r={radius} stroke="#fff" strokeWidth="6"/>
    <circle cx={x} cy={y} r={radius} stroke="#126cff" strokeWidth="3"/>
  </g>
}

type Props={sim:Scenario;highlighted?:string;selected?:Entry;frame:Frame;time:number;selection:number;qr?:boolean;onSelect?:(i:number)=>void;zone?:(id:string)=>void;mobile?:boolean}
export function CrowdMap({sim,frame,time,selection,selected,qr,highlighted,onSelect,zone,mobile}:Props){
  const trip=sim.featured[selection]
  const party=trip && partyFor(trip)
  const box=trip&&!qr?focus(trip):whole
  const zoomed=box!==whole
  const path=trip&&!qr?trip.path.map(p=>p.join(',')).join(' '):''
  // The host drawing owns the terrain, scale, heat palette, pins and legend.
  const loads = Object.fromEntries(zones.map(({id})=>[id,frame.present[id]*100/(id==='stage'?4000:capacity)]))
  return <div className={s.map}>
    <OperatorDrawing box={box} loads={loads} highlights={origins} hidePins={zoomed||qr} onZone={zoomed||qr?undefined:zone}>
      {!zoomed&&!qr&&!selected?.offer&&sim.featured.map(t=>time<t.arrival&&<g key={t.from} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <polyline points={t.path.join(' ')} stroke="white" strokeWidth="4.5" opacity=".8" vectorEffect="non-scaling-stroke"/>
        <polyline points={t.path.join(' ')} stroke="#5737bd" strokeWidth="2.5" strokeDasharray="4 6" strokeDashoffset={-time/2} vectorEffect="non-scaling-stroke"/>
      </g>)}
      <Dots sim={sim} time={time}/>
      {selected?.offer&&<Inspected entry={selected} time={time}/>}
      {path && <g strokeLinejoin="round" strokeLinecap="round" fill="none">
        <polyline points={path} stroke="white" strokeWidth="10" vectorEffect="non-scaling-stroke"/>
        <polyline points={path} stroke="#2536c8" strokeWidth="6" vectorEffect="non-scaling-stroke"/>
        <polyline points={path} stroke="white" strokeWidth="2" strokeDasharray="1 9" vectorEffect="non-scaling-stroke"/>
      </g>}
      {qr && zones.filter(z=>z.id!=='stage').map(({id})=>{
        const [x,y]=SPOTS[id], [a,b]=labels[id]??SPOTS[id]
        return <line key={id} x1={x} y1={y} x2={a} y2={b} stroke="#23162d" strokeWidth={2}/>
      })}
    </OperatorDrawing>
    <div className={s.overlay} style={{aspectRatio:box.w+'/'+box.h,width:'min(100cqw,'+(100*box.w/box.h)+'cqh)'}}>
      {!zoomed && zones.map(({id,name})=>{
        if(id==='stage')return mobile?null:<button key={id} style={pointStyle(labels.stage,box)} className={s.stage} onClick={()=>zone?.(id)}>
          <Music2 size={16}/> Center Stage · 4.000 <small>0 invitații</small>
        </button>
        if(!qr)return null
        return <button key={id} style={pointStyle(labels[id]??SPOTS[id],box)}
          className={s.badge} aria-pressed={mobile?highlighted===id:undefined} aria-label={name+' · Ecrane QR'} onClick={()=>zone?.(id)}>
          <QrCode size={16}/>{(tag[id]??name).split(' ')[0]}
        </button>
      })}
      {(zoomed?[trip]:sim.featured).map(t=>{
        const i=sim.featured.indexOf(t)
        if(qr||selected?.offer)return null
        if(mobile)return <span key={i} style={pointStyle(position(t,time),box)} className={s.dot} aria-label="Poziție simulată">{t.profile?origins.indexOf(t.from)+1:'•'}</span>
        const atPin=!zoomed&&(time<=t.depart || time>=t.arrival)
        return <button key={i} style={pointStyle(position(t,time),box)} className={s.dot} data-pin={atPin} aria-label={'Urmărește '+t.profile!.name} onClick={()=>onSelect?.(i)}>
          {i+1}
        </button>
      })}
      {zoomed && <>
        <span className={s.start} data-up={trip.path[0][1]<trip.path.at(-1)![1]} style={pointStyle(trip.path[0],box)}>{mobile?<><QrCode size={14}/> QR start</>:zoneNameShort(trip.from)}</span>
        <span className={s.finish} data-up={trip.path[0][1]>=trip.path.at(-1)![1]} style={pointStyle(trip.path.at(-1)!,box)}>{mobile?<><QrCode size={14}/> QR quest</>:trip.station.name}</span>
        {party&&<span className={s.dj} style={pointStyle(party.point,box)}><Music2 size={15}/>{mobile?'DJ':party.name}</span>}
      </>}
    </div>
  </div>
}
function zoneNameShort(id:string){return tag[id]??zones.find(z=>z.id===id)!.name}
