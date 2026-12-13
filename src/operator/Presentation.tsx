import { memo, useState, useEffect, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Play, ArrowRight, Armchair, Hourglass, Landmark, Salad, Send, Sparkles, UsersRound } from 'lucide-react'
import { familyHeat, type HeatSample } from './familyHeat'
import { romaniaTime } from '../ui/romaniaTime'
import { ZONES } from '../adventures/quests'
import { Sites } from '../map/Sites'
import { Terrain } from '../map/Terrain'
import { SPOTS } from '../map/walk'
import { operatorBox, levels, levelFor } from './mapScale'
import s from './Presentation.module.css'

// The three-family example remains the initial view. Both modes use the same map.
const origin = { id:'south', name:'Promenada Sud', load:95 }
const destinations = [
  { id:'museum', name:'Muzeul Planetelor', load:38, Icon:Landmark, tint:'blue' },
  { id:'solia', name:'SOLIA', load:49, Icon:Salad, tint:'pink' },
]
const metrics = [
  { label:'Grupuri eligibile', count:3, Icon:UsersRound, tint:'blue' },
  { label:'Invitații trimise', count:2, Icon:Send, tint:'pink' },
  { label:'Locuri rezervate', count:8, Icon:Armchair, tint:'yellow' },
]
const featured = [origin,...destinations]
const zones = ZONES.map(zone => {
  const focus = featured.find(item=>item.id===zone.id)
  const load = focus?.load ?? zone.occupancy
  const [x,y] = SPOTS[zone.id]
  return {id:zone.id, name:focus?.name ?? zone.name, load, x, y, active:!!focus,
    color:levels[levelFor(load)].color}
})

// Paths are direction indicators on the illustration, not turn-by-turn navigation.
const paths = [
  'M955 547 C887 582 937 628 986 616',
  'M1006 524 C1056 481 1081 444 1142 445',
]
const Ground = memo(function Ground() {
  return <g className={s.terrain}><Terrain/><Sites/></g>
})

type MapProps = {
  box?: typeof operatorBox
  loads?: Record<string,number>
  families?: ReturnType<typeof familyHeat>
  highlights?: string[]
  hidePins?: boolean
  children?: ReactNode
  onZone?: (id:string)=>void
}

export function OperatorDrawing({box=operatorBox, loads, families, highlights, hidePins, children, onZone}:MapProps) {
  const values = loads ? zones.map(zone=>{
    const active = highlights?.includes(zone.id) ?? false
    const load = loads[zone.id]
    return {...zone, active, load, color:levels[levelFor(load)].color}
  }) : families ? zones.map(z=>({...z,load:families.loads[z.id],color:levels[levelFor(families.loads[z.id])].color})) : zones
  const names = highlights ? values.filter(zone=>zone.active) : featured
  return <svg className={s.drawing} viewBox={[box.x,box.y,box.w,box.h].join(' ')} role={onZone?'group':'img'}
        aria-label={loads?'10.000 de persoane simulate pe harta NIBIRU':'Promenada Sud, Muzeul Planetelor și SOLIA · trasee propuse pentru familii'}>
        <defs>
          {levels.map((level,i)=><radialGradient id={'operator-area-'+i} key={level.name}>
            <stop stopColor={level.color} stopOpacity=".95"/>
            <stop offset=".44" stopColor={level.color} stopOpacity=".63"/>
            <stop offset="1" stopColor={level.color} stopOpacity="0"/>
          </radialGradient>)}
          <marker id="operator-arrow" orient="auto" markerUnits="userSpaceOnUse"
            markerWidth="25" markerHeight="27" refX="19" refY="13.5">
            <path d="M2 2 L23 13.5 2 25 6 13.5Z" fill="#5737bd" stroke="white" strokeWidth="2.5" strokeLinejoin="round"/>
          </marker>
        </defs>
        <Ground/>
        {(!families||families.active||families.local)&&values.map(({id,x,y,load,active})=><circle key={id} cx={x} cy={y}
          r={id===origin.id ? 112 : active ? 87 : 58+load*.38} opacity={active ? .94 : .62}
          fill={'url(#operator-area-'+levelFor(load)+')'}/>)}
        {children ?? <g fill="none" strokeLinecap="round">
          {paths.map((path,i)=>families&&!families.stops[i].accepted?null:<g key={path}>
            <path d={path} stroke="white" strokeWidth="10"/>
            <path d={path} stroke="#5737bd" strokeWidth="6" markerEnd="url(#operator-arrow)"/>
          </g>)}
        </g>}
        {!hidePins && values.map(({id,x,y,load,name,active,color})=>{
          if (loads && id==='stage') return null
          const radius = id===origin.id ? 27 : active ? 23 : 17
          const text = String(load).replace('.',',')+'%'
          const interaction = onZone && {
            role:'button', tabIndex:0, 'aria-label':name+' · '+text, className:s.pin,
            onClick:()=>onZone(id),
            onKeyDown:(event: React.KeyboardEvent<SVGGElement>)=>{
              if(event.key==='Enter'||event.key===' '){event.preventDefault();onZone(id)}
            },
          }
          return <g key={id} transform={'translate('+x+' '+y+')'} {...interaction}>
            <title>{name} · {text}</title>
            {active && <circle r={radius+5} fill="white" stroke="#18151f" strokeWidth="2.6"/>}
            <circle r={radius} fill={color} stroke={active ? '#17151e' : '#fff'} strokeWidth={active ? 2 : 2.5}/>
            <text textAnchor="middle" fill="#17151e" fontSize={text.length>4 ? (active?14:10) : active ? 17 : 12} fontWeight="880" letterSpacing="-.5" y={active ? 6 : 4}>{text}</text>
          </g>
        })}
        {!hidePins && names.map(item=>{
          const [x,y] = SPOTS[item.id]
          const w = item.id==='south' ? 152 : item.id==='museum' ? 169 : item.id==='neon' ? 149 : 79
          const left = item.id==='south' ? x-37-w : x+34
          return <g key={item.id} transform={'translate('+left+' '+(y-16)+')'}>
            <rect width={w} height="32" fill="#131217" rx="10"/>
            <text x={w/2} y="21" fill="white" textAnchor="middle" fontSize="16" letterSpacing="-.4" fontWeight="800">{item.name}</text>
          </g>
        })}
      </svg>
}

export function OccupancyMap({children}:{children?:ReactNode}) {
  return <figure className={s.map}>
    <div className={s.window}>
      {children ?? <>
        <OperatorDrawing/>
        <Link className={s.run} to="/operator?demo=10000"><Play size={15} fill="currentColor"/> Simulare · 10.000</Link>
      </>}
    </div>
    <figcaption className={s.legend}>
      {levels.map(level=><span key={level.name}><i style={{background:level.color}}/>{level.name} <small>{level.range}</small></span>)}
    </figcaption>
  </figure>
}

const statusText={ACTIVE:'n8n · demo',UNCONFIGURED:'Date simulate',STALE:'Date expirate',WAITING:'Așteptăm n8n',STOPPED:'Flux oprit',OFFLINE:'Fără conexiune'}
function Decisions({sample,plan}:{sample:HeatSample;plan:ReturnType<typeof familyHeat>}) {
  const {proposed,active,local}=plan
  return <section className={s.decisions} aria-labelledby="decisions-heading">
    <div className={s.intro}>
      <div className={s.line}>
        <h2 id="decisions-heading"><Sparkles size={24} aria-hidden="true"/>Decizii AI</h2>
        <span role="status" className={s.simulation}>{statusText[sample.status]}</span>
      </div>
      <p>Secret Planet · 3 familii × 4 persoane{active&&sample.at?' · '+romaniaTime(sample.at):''}</p>
    </div>
    {destinations.map(({id,name,Icon,tint},i)=>{
      const {accepted,family,before,load,open}=plan.stops[i]
      return <article key={id} className={s.destination} data-tint={tint}>
        <div className={s.label}>
          <div className={s.symbol}><Icon aria-hidden="true"/></div>
          <div><h3>{name}</h3><p>{accepted?(family===1?'Prima familie':'A doua familie')+' · 4 locuri propuse':!open&&active?'Închis':'Fără propunere'}</p></div>
        </div>
        <div className={s.line}>
          <div className={s.change}>{active||local?<>{before}% <ArrowRight size={20} aria-label="devine"/> <strong>{load}%</strong></>:'—'}</div>
          <span className={s.threshold}>Prag 50%</span>
        </div>
        <div className={s.bar} aria-hidden="true">
          <div style={{width:(active||local?load:0)+'%'}}><span style={{width:(load?before/load*100:0)+'%'}}/></div>
        </div>
      </article>
    })}
    <article className={s.wait} data-tint="yellow">
      <div className={s.line}>
        <h3>{proposed===2?'A treia familie':(3-proposed)+' familii'}</h3>
        <span><Hourglass size={15} aria-hidden="true"/>În așteptare</span>
      </div>
      <p>{!active&&!local?'Recomandările sunt suspendate până la următoarea măsurătoare validă.':
        plan.limit===0?'Nu există suficientă aglomerație pentru a muta o familie de patru persoane.':
        proposed===2 && plan.stops[0].before===25 && plan.stops[1].before===29?
        'Încă 4 persoane ar duce Muzeul la 52% și SOLIA la 69%.':
        'Păstrăm grupurile împreună și destinațiile sub 50% ocupare.'}</p>
    </article>
  </section>
}

export function OperatorHeader({summary, counts,projected=false}:{summary?:ReactNode; counts?:[string,string,string];projected?:boolean}) {
  return <header className={s.header}>
      <div>
        <h1>Harta aglomerației</h1>
        <p>{summary ?? <><i/>{origin.name} <span>·</span> <b>{origin.load}% ocupare</b></>}</p>
      </div>
      <div className={s.metrics}>
        {metrics.map(({label,count,Icon,tint},index)=>
          <div key={label} data-tint={tint}>
            <div className={s.count}><Icon size={22} aria-hidden="true"/><strong>{counts?.[index] ?? count}</strong></div>
            <span>{projected?['Grupuri demo','Propuneri','Locuri propuse'][index]:label}</span>
          </div>)}
      </div>
    </header>
}

export default function Presentation() {
  const [sample,update]=useState<HeatSample>({status:'UNCONFIGURED'})
  useEffect(()=>{
    let stopped=false, timer=0, expiry=0
    async function refresh(){
      try{
        const start=performance.now()
        const res=await fetch('/api/quests/heat/demo',{cache:'no-store',signal:AbortSignal.timeout(4500)})
        if(!res.ok)throw Error()
        const next:HeatSample=await res.json()
        if(stopped)return
        clearTimeout(expiry)
        if(next.status==='ACTIVE'){
          const remaining=(next.ttl??0)-(performance.now()-start)
          if(remaining>0)expiry=window.setTimeout(()=>update({status:'STALE'}),remaining)
          else next.status='STALE'
        }
        update(next)
        if(next.status==='UNCONFIGURED'){timer=window.setTimeout(refresh,20000);return}
      }catch{if(!stopped){clearTimeout(expiry);update({status:'OFFLINE'})}}
      if(!stopped)timer=window.setTimeout(refresh,10000)
    }
    void refresh()
    return ()=>{stopped=true;clearTimeout(timer);clearTimeout(expiry)}
  },[])
  const plan=familyHeat(sample)
  const {source,proposed,local,active}=plan
  return <>
    <OperatorHeader projected counts={['3',String(proposed),String(4*proposed)]}
      summary={<>Promenada Sud · <b>{active||local?source.open?source.occupancy+'% ocupare':'Închisă':statusText[sample.status]}</b></>}/>
    <div className={s.grid}><OccupancyMap>
      <OperatorDrawing families={plan} hidePins={!active&&!local}/>
      <Link className={s.run} to="/operator?demo=10000"><Play size={15} fill="currentColor"/> Simulare · 10.000</Link>
    </OccupancyMap><Decisions sample={sample} plan={plan}/></div>
  </>
}
