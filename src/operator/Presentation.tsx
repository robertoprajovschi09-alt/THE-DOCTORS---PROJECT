import { ArrowRight, Armchair, Hourglass, Landmark, Salad, Send, Sparkles, UsersRound } from 'lucide-react'
import { ZONES } from '../adventures/quests'
import { Sites } from '../map/Sites'
import { Terrain } from '../map/Terrain'
import { SPOTS } from '../map/walk'
import s from './Presentation.module.css'

// One fixed illustration for pre-judging. No operator session, requests or reservations.
const origin = { id:'south', name:'Promenada Sud', load:95 }
const destinations = [
  { id:'museum', name:'Muzeul Planetelor', family:'Prima familie', before:25, load:38, Icon:Landmark, tint:'blue' },
  { id:'solia', name:'SOLIA', family:'A doua familie', before:29, load:49, Icon:Salad, tint:'pink' },
]
const metrics = [
  { label:'Grupuri eligibile', count:3, Icon:UsersRound, tint:'blue' },
  { label:'Invitații trimise', count:2, Icon:Send, tint:'pink' },
  { label:'Locuri rezervate', count:8, Icon:Armchair, tint:'yellow' },
]
const levels = [
  { name:'Liber', range:'0–49%', color:'#2bd991', max:49 },
  { name:'Moderat', range:'50–69%', color:'#ffda45', max:69 },
  { name:'Aglomerat', range:'70–89%', color:'#ff902f', max:89 },
  { name:'Critic', range:'90–100%', color:'#ff504b', max:100 },
]
const featured = [origin,...destinations]
const zones = ZONES.map(zone => {
  const focus = featured.find(item=>item.id===zone.id)
  const load = focus?.load ?? zone.occupancy
  const [x,y] = SPOTS[zone.id]
  return {id:zone.id, name:focus?.name ?? zone.name, load, x, y, active:!!focus,
    color:levels.find(level=>load<=level.max)!.color}
})

// Paths are direction indicators on the illustration, not turn-by-turn navigation.
const paths = [
  'M955 547 C887 582 937 628 986 616',
  'M1006 524 C1056 481 1081 444 1142 445',
]
function OccupancyMap() {
  return <figure className={s.map}>
    <div className={s.window}>
      <svg className={s.drawing} viewBox="714 210 884 536" role="img"
        aria-label="De la Promenada Sud, 95% ocupare, o familie merge la Muzeul Planetelor și una la SOLIA.">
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
        <g className={s.terrain}><Terrain/><Sites/></g>
        {zones.map(({id,x,y,load,active})=><circle key={id} cx={x} cy={y}
          r={id===origin.id ? 112 : active ? 87 : 58+load*.38} opacity={active ? .94 : .62}
          fill={'url(#operator-area-'+levels.findIndex(l=>load<=l.max)+')'}/>)}
        <g fill="none" strokeLinecap="round">
          {paths.map(path=><g key={path}>
            <path d={path} stroke="white" strokeWidth="10"/>
            <path d={path} stroke="#5737bd" strokeWidth="6" markerEnd="url(#operator-arrow)"/>
          </g>)}
        </g>
        {zones.map(({id,x,y,load,name,active,color})=>{
          const radius = id===origin.id ? 27 : active ? 23 : 17
          return <g key={id} transform={'translate('+x+' '+y+')'}>
            <title>{name} · {load}%</title>
            {active && <circle r={radius+5} fill="white" stroke="#18151f" strokeWidth="2.6"/>}
            <circle r={radius} fill={color} stroke={active ? '#17151e' : '#fff'} strokeWidth={active ? 2 : 2.5}/>
            <text textAnchor="middle" fill="#17151e" fontSize={active ? 17 : 12} fontWeight="880" letterSpacing="-.5" y={active ? 6 : 4}>{load}%</text>
          </g>
        })}
        {featured.map(item=>{
          const [x,y] = SPOTS[item.id]
          const w = item.id==='south' ? 152 : item.id==='museum' ? 169 : 79
          const left = item.id==='south' ? x-37-w : x+34
          return <g key={item.id} transform={'translate('+left+' '+(y-16)+')'}>
            <rect width={w} height="32" fill="#131217" rx="10"/>
            <text x={w/2} y="21" fill="white" textAnchor="middle" fontSize="16" letterSpacing="-.4" fontWeight="800">{item.name}</text>
          </g>
        })}
      </svg>
    </div>
    <figcaption className={s.legend}>
      {levels.map(level=><span key={level.name}><i style={{background:level.color}}/>{level.name} <small>{level.range}</small></span>)}
    </figcaption>
  </figure>
}

function Decisions() {
  return <section className={s.decisions} aria-labelledby="decisions-heading">
    <div className={s.intro}>
      <div className={s.line}>
        <h2 id="decisions-heading"><Sparkles size={24} aria-hidden="true"/>Decizii AI</h2>
        <span className={s.simulation}>Date simulate</span>
      </div>
      <p>Secret Planet · 3 familii a câte 4 persoane</p>
    </div>
    {destinations.map(({id,name,family,before,load,Icon,tint})=>
      <article key={id} className={s.destination} data-tint={tint}>
        <div className={s.label}>
          <div className={s.symbol}><Icon aria-hidden="true"/></div>
          <div><h3>{name}</h3><p>{family} · 4 locuri rezervate</p></div>
        </div>
        <div className={s.line}>
          <div className={s.change}>{before}% <ArrowRight size={20} aria-label="devine"/> <strong>{load}%</strong></div>
          <span className={s.threshold}>Prag 50%</span>
        </div>
        <div className={s.bar} aria-hidden="true">
          <div style={{width:load+'%'}}><span style={{width:before/load*100+'%'}}/></div>
        </div>
      </article>
    )}
    <article className={s.wait} data-tint="yellow">
      <div className={s.line}>
        <h3>A treia familie</h3>
        <span><Hourglass size={15} aria-hidden="true"/>În așteptare</span>
      </div>
      <p>Încă 4 persoane ar depăși pragul de 50% la ambele destinații. Muzeul ar ajunge la <b>52%</b>, iar SOLIA la <b>69%</b>.</p>
    </article>
  </section>
}

export default function Presentation() {
  return <>
    <header className={s.header}>
      <div>
        <h1>Harta aglomerației</h1>
        <p><i/>{origin.name} <span>·</span> <b>{origin.load}% ocupare</b></p>
      </div>
      <div className={s.metrics}>
        {metrics.map(({label,count,Icon,tint})=>
          <div key={label} data-tint={tint}>
            <div className={s.count}><Icon size={22} aria-hidden="true"/><strong>{count}</strong></div>
            <span>{label}</span>
          </div>)}
      </div>
    </header>
    <div className={s.grid}><OccupancyMap/><Decisions/></div>
  </>
}
