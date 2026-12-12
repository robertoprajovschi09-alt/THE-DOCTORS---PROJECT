import { useEffect, useMemo, useRef } from 'react'
import { Music2, QrCode } from 'lucide-react'
import { OperatorDrawing } from '../Presentation'
import { operatorBox as whole } from '../mapScale'
import { SPOTS, type Point } from '../../map/walk'
import { capacity, counts, origins, partyFor, position, zones, type Frame, type Scenario, type Trip } from './model'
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

// One seed per visitor. Only the people with an accepted invitation move.
function scatter(zone:string,index:number):Point {
  const [x,y]=SPOTS[zone]
  const concert=zone==='stage'
  // Two independent, repeatable samples avoid a rotating spiral on replay.
  const sample=(n:number)=>{
    const v=Math.sin(n*127.1+x*37.7+y*113.3)*43758.5453
    return v-Math.floor(v)
  }
  const r=Math.sqrt(sample(index*2))*(concert?93:Math.min(62,23+counts[zone]*.04))
  const a=sample(index*2+1)*Math.PI*2
  return [x+Math.cos(a)*r*(concert?1.12:1),y+Math.sin(a)*r*(concert?.78:.8)]
}
const clouds=zones.map(z=>{
  const dots=Array.from({length:z.initial+500},(_,i)=>scatter(z.id,i))
  return {...z,dots}
})
function crowdCanvas(sim:Scenario) {
  const bg=document.createElement('canvas')
  bg.width=whole.w*2;bg.height=whole.h*2
  const ctx=bg.getContext('2d')!
  ctx.setTransform(2,0,0,2,-whole.x*2,-whole.y*2)
  const moves=new Set(sim.trips.flatMap(t=>Array.from({length:t.size},(_,i)=>t.from+':'+(t.index+i))))
  const landings: Record<string,number>={...counts}
  const colors:Record<string,string>={stage:'#55228a80',south:'#c62f2ac9',solia:'#bd5e04bd',neon:'#c07106c7'}
  for(const z of clouds){
    ctx.fillStyle=colors[z.id]??'#0a60449c'
    const d=z.id==='stage'?1.5:2
    for(let i=0;i<z.initial;i++)if(!moves.has(z.id+':'+i)){
      const [x,y]=z.dots[i]
      ctx.fillRect(x,y,d,d)
    }
  }
  const moving=sim.trips.map(trip=>{
    const finish=clouds.find(z=>z.id===trip.station.zone)!
    return {trip,group:Array.from({length:trip.size},(_,i)=>({
      start:scatter(trip.from,trip.index+i),end:finish.dots[landings[finish.id]++],
    }))}
  })
  return {bg,moving,colors}
}
function Dots({sim,time}:{sim:Scenario;time:number}){
  const canvas=useRef<HTMLCanvasElement>(null)
  const data=useMemo(()=>crowdCanvas(sim),[sim])
  useEffect(()=>{
    const ctx=canvas.current?.getContext('2d')
    if(!ctx)return
    ctx.resetTransform()
    ctx.clearRect(0,0,data.bg.width,data.bg.height)
    ctx.drawImage(data.bg,0,0)
    ctx.setTransform(2,0,0,2,-whole.x*2,-whole.y*2)
    for(const {trip,group} of data.moving){
      const onRoad=time>=trip.depart && time<trip.arrival
      const current=onRoad?position(trip,time):null
      ctx.fillStyle=current?'#5425ac':time<trip.depart?data.colors[trip.from]:'#086d51bc'
      group.forEach(({start,end},i)=>{
        const [x,y]=current??(time<trip.depart?start:end)
        if(current)ctx.fillRect(x+Math.sin(trip.index+i)*4,y+Math.cos(trip.index+i)*4,3.8,3.8)
        else ctx.fillRect(x,y,2,2)
      })
    }
  },[data,time])
  return <foreignObject {...{x:whole.x,y:whole.y,width:whole.w,height:whole.h}} pointerEvents="none">
    <canvas aria-hidden="true" ref={canvas} width={whole.w*2} height={whole.h*2} style={{width:whole.w,height:whole.h}}/>
  </foreignObject>
}

type Props={sim:Scenario;frame:Frame;time:number;selection:number;qr?:boolean;onSelect?:(i:number)=>void;zone?:(id:string)=>void;mobile?:boolean}
export function CrowdMap({sim,frame,time,selection,qr,onSelect,zone,mobile}:Props){
  const trip=sim.featured[selection]
  const party=trip && partyFor(trip)
  const box=trip&&!qr?focus(trip):whole
  const zoomed=box!==whole
  const path=trip&&!qr?trip.path.map(p=>p.join(',')).join(' '):''
  // The host drawing owns the terrain, scale, heat palette, pins and legend.
  const loads = Object.fromEntries(zones.map(({id})=>[id,frame.present[id]*100/(id==='stage'?4000:capacity)]))
  return <div className={s.map}>
    <OperatorDrawing box={box} loads={loads} highlights={origins} hidePins={zoomed||qr} onZone={zoomed||qr?undefined:zone}>
      <Dots sim={sim} time={time}/>
      {!zoomed&&!qr&&sim.featured.map(t=>time<t.arrival&&<g key={t.from} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <polyline points={t.path.join(' ')} stroke="white" strokeWidth="4.5" opacity=".8" vectorEffect="non-scaling-stroke"/>
        <polyline points={t.path.join(' ')} stroke="#5737bd" strokeWidth="2.5" strokeDasharray="4 6" strokeDashoffset={-time/2} vectorEffect="non-scaling-stroke"/>
      </g>)}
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
        if(id==='stage')return <button key={id} style={pointStyle(labels.stage,box)} className={s.stage} onClick={()=>zone?.(id)}>
          <Music2 size={16}/> Center Stage · 4.000 <small>0 invitații</small>
        </button>
        if(!qr)return null
        return <button key={id} style={pointStyle(labels[id]??SPOTS[id],box)}
          className={s.badge} aria-label={name+' · Ecrane QR'} onClick={()=>zone?.(id)}>
          <QrCode size={16}/>{(tag[id]??name).split(' ')[0]}
        </button>
      })}
      {(zoomed?[trip]:sim.featured).map(t=>{
        const i=sim.featured.indexOf(t)
        if(qr)return null
        if(mobile)return <span key={i} style={pointStyle(position(t,time),box)} className={s.dot} aria-label="Poziție simulată">{t.profile?origins.indexOf(t.from)+1:'•'}</span>
        const atPin=!zoomed&&(time<=t.depart || time>=t.arrival)
        return <button key={i} style={pointStyle(position(t,time),box)} className={s.dot} data-pin={atPin} aria-label={'Urmărește '+t.profile!.name} onClick={()=>onSelect?.(i)}>
          {i+1}
        </button>
      })}
      {zoomed && <>
        <span className={s.start} data-up={trip.path[0][1]<trip.path.at(-1)![1]} style={pointStyle(trip.path[0],box)}>{zoneNameShort(trip.from)}</span>
        <span className={s.finish} data-up={trip.path[0][1]>=trip.path.at(-1)![1]} style={pointStyle(trip.path.at(-1)!,box)}>{trip.station.name}</span>
        {party&&<span className={s.dj} style={pointStyle(party.point,box)}><Music2 size={15}/>{mobile?'DJ':party.name}</span>}
      </>}
    </div>
  </div>
}
function zoneNameShort(id:string){return tag[id]??zones.find(z=>z.id===id)!.name}
