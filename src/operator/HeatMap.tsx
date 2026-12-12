import { memo, useMemo, useState, type CSSProperties } from 'react'
import { ArrowRight, Check, ChevronDown, CircleSlash, Focus, List, Map as MapIcon, MapPin, Minus, Plus, Radar, RotateCcw, Users } from 'lucide-react'
import { QUESTS, ZONES, type Series, type Station } from '../adventures/quests'
import { band, baselineFree, loadPercent, preview, type Band } from '../adventures/traffic'
import { Terrain } from '../map/Terrain'
import { Sites } from '../map/Sites'
import { useCamera } from '../map/useCamera'
import { SPOTS, walkingPath } from '../map/walk'
import type { Occupancy } from '../passport/types'
import s from './HeatMap.module.css'

export type Adjustment = { action:'opening'; zone:string; open:boolean } | { action:'capacity'; zone:string; occupancy:number }
type Props = { zones:Occupancy[]; update:(change:Adjustment)=>Promise<boolean>; busy:boolean; stale:boolean }
type Selection = { zones:Occupancy[]; selected:string; choose:(id:string)=>void }

const levels: Record<Band, [string,string,string]> = {
  low:['#2bd991','Liber','0–49%'],
  medium:['#ffda45','Moderat','50–69%'],
  high:['#ff902f','Aglomerat','70–89%'],
  critical:['#ff504b','Critic','90–100%'],
  closed:['#a8a8b6','Închis',''],
}
const tint = (b:Band) => ({'--heat':levels[b][0]}) as CSSProperties
const points = ZONES.map(z=>SPOTS[z.id])
const short:Record<string,string> = {
  south:'The Planet', wheel:'Roata', court:'Baschet', museum:'Muzeul Planetelor', neon:'Neon Universe',
}
const textFor = (z:Occupancy) => z.open ? loadPercent(z)+'%' : 'Închis'
const seats = (n:number) => n===1 ? '1 loc liber' : n+(n>=20?' de':'')+' locuri libere'
const byLoad = (a:Occupancy,b:Occupancy) => Number(b.open)-Number(a.open) || loadPercent(b)-loadPercent(a) || a.name.localeCompare(b.name,'ro')

// The drawing stays mounted as the session refreshes. The heat layer carries
// aggregated capacity and holds, never coordinates of individual visitors.
const Ground = memo(function Ground() {
  return <svg width="1741" height="913" viewBox="0 0 1741 913" aria-hidden="true">
    <Terrain/><Sites/>
  </svg>
})

function Drawing({zones,selected,choose,target}:Selection & {target?:string}) {
  const {canvas,frame,cam,reset,zoom,moved,controls,dragging} = useCamera(points,false,'operator',()=>{},true)
  const {x,y,k} = cam
  const path = useMemo(()=>target ? walkingPath('promenada',target) : [],[target])
  const compact = k<.69
  const pins = zones.map(z=>{
    const [a,b] = SPOTS[z.id]
    return {z, px:x+a*k, py:y+b*k}
  })
  // Spread only the badges at small scales. The heat and route always use exact map coordinates.
  const layout = pins.map(({px,py})=>[px,py])
  const gap = compact ? 35 : 46
  for (let pass=0;pass<8;pass++) {
    for (const [i,a] of layout.entries()) {
      for (let j=i+1;j<layout.length;j++) {
        const b=layout[j], dx=a[0]-b[0], dy=a[1]-b[1]
        const d=Math.hypot(dx,dy)
        if (!d || d>=gap) continue
        const n=(gap/d-1)/2
        a[0]+=dx*n; a[1]+=dy*n; b[0]-=dx*n; b[1]-=dy*n
      }
    }
  }
  const pad=compact?16:21
  const rects = layout.map(([a,b])=>[a-pad,b-pad,a+pad,b+pad])
  const names = new Map<string,boolean>()
  const priority = (z:Occupancy) => z.id===selected ? 3 : z.id===target ? 2 : band(z)==='critical' ? 1 : 0
  for(const {z,i} of zones.map((z,i)=>({z,i})).sort((a,b)=>priority(b.z)-priority(a.z))) {
    if(k<.57 && !priority(z) && !['stage','rink','beach','neon'].includes(z.id)) continue
    const [a,b]=layout[i]
    const w=(short[z.id]??z.name).length*3.25+9
    for(const above of [false,true]) {
      const t=above?b-pad-24:b+pad+2
      if(rects.some(([x1,y1,x2,y2])=>a+w>x1 && a-w<x2 && t+21>y1 && t<y2)) continue
      names.set(z.id,above)
      rects.push([a-w,t,a+w,t+21])
      break
    }
  }
  const pathString = path.map(([a,b])=>[x+a*k,y+b*k]).join(' ')
  return <>
    <div className={s.frame} ref={frame}/>
    <div className={s.canvas} tabIndex={0} role="region" aria-label="Ocuparea pe harta NIBIRU" ref={canvas}
      {...controls} data-moving={dragging} data-compact={compact}>
      <div className={s.paper} style={{transform:'translate3d('+x+'px,'+y+'px,0) scale('+k+')'}}>
        <Ground/>
      </div>
      {pins.map(({z,px,py})=>{
        const diameter = Math.max(70,Math.min(290,k*(134+loadPercent(z)*1.24)))
        return <i aria-hidden="true" key={z.id} className={s.glow}
          style={{...tint(band(z)),left:px,top:py,width:diameter,height:diameter}}/>
      })}
      {!!path.length && <svg className={s.route} aria-hidden="true" width="100%" height="100%">
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <polyline stroke="white" strokeWidth="7" points={pathString}/>
          <polyline stroke="#5435bd" strokeWidth="4" points={pathString}/>
          <polyline stroke="white" strokeWidth="2" strokeDasharray=".5 9" points={pathString}/>
        </g>
        <circle cx={x+path[0][0]*k} cy={y+path[0][1]*k} r="5.5" fill="#5435bd" stroke="white" strokeWidth="2.5"/>
      </svg>}
      {pins.map(({z},i)=>{
        const active=z.id===selected, dest=z.id===target
        const [left,top]=layout[i]
        const title=z.name+' · '+textFor(z)+(z.open ? ' · '+seats(z.free) : '')
        return <button key={z.id} className={s.pin} data-heat-pin={z.id} data-band={band(z)}
          aria-label={title} aria-pressed={active} title={title} data-target={dest}
          onClick={e=>{ if(!e.detail || !moved.current)choose(z.id) }}
          style={{...tint(band(z)),left,top}}>
          <span>{z.open ? textFor(z) : <CircleSlash size={16}/>}</span>
          <b data-above={names.get(z.id)} data-visible={names.has(z.id)}>{short[z.id]??z.name}</b>
        </button>
      })}
    </div>
    <div className={s.zoom}>
      <button onClick={()=>zoom(1.38)} disabled={k>=3.8} aria-label="Mărește harta"><Plus/></button>
      <button onClick={()=>zoom(1/1.38)} disabled={k<=.175} aria-label="Micșorează harta"><Minus/></button>
      <button onClick={reset} aria-label="Recentrează harta"><Focus/></button>
    </div>
  </>
}

function AllZones({zones,selected,choose}:Selection) {
  return <div className={s.table}>
    <div><span>Zonă</span><span>Ocupare</span><span>Libere</span><span>Rezervate</span><span>Validări</span></div>
    {[...zones].sort(byLoad).map(z => <button key={z.id} aria-pressed={z.id===selected} onClick={()=>choose(z.id)} style={tint(band(z))}>
      <strong><i/><span>{z.name}<small>Oferte {z.offered} · Acceptări {z.accepted}</small></span></strong><b>{textFor(z)}</b><span>{z.free}/{z.capacity}</span><span>{z.reserved}</span><span>{z.completed}</span>
    </button>)}
  </div>
}

function Suggestion({zones,station,quest,size,onQuest,onSize,choose,previous}:{
  previous?:string; zones:Occupancy[]; station?:Station; quest:Series; size:number; onQuest:(id:Series)=>void; onSize:(n:number)=>void; choose:(id:string)=>void
}) {
  const area=zones.find(z=>z.id===station?.zone)
  return <section className={s.preview}>
    <div className={s.previewTitle}><Radar size={19}/><h2>Recomandare</h2><span>Pașaport nou</span></div>
    <div className={s.choices}>
      <label>
        <select value={quest} onChange={e=>onQuest(e.target.value as Series)} aria-label="Quest simulat">
          {QUESTS.map(q=><option key={q.id} value={q.id}>{q.title}</option>)}
        </select><ChevronDown size={16}/>
      </label>
      <label><Users size={15}/>
        <select value={size} onChange={e=>onSize(Number(e.target.value))} aria-label="Persoane în grup">
          {[1,2,3,4,5,6].map(n=><option key={n}>{n}</option>)}
        </select><ChevronDown size={16}/>
      </label>
    </div>
    <div aria-live="polite" className={s.prediction} data-recommendation={area?.id??'none'}>
      {area && station ? <button onClick={()=>choose(area.id)} aria-label={'Selectează destinația '+area.name}>
        <MapPin size={20}/><span><strong>{area.name}</strong>
          <small>{station.walk} min pe jos · {seats(area.free)} · {station.cost}</small>
        </span><ArrowRight size={17}/>
      </button> : <p>Nicio oprire disponibilă pentru acest grup și acest quest.</p>}
    </div>
    <p>{previous && area ? 'După aplicare, '+area.name+' înlocuiește '+previous+' pentru vizitatorii noi cu aceste opțiuni.' : 'Traseul pornește de pe Promenadă. Simularea nu rezervă locuri.'}</p>
  </section>
}

export default function HeatMap({zones,update,busy,stale}:Props) {
  const [picked,pick] = useState('museum')
  const [amount,edit] = useState<number|null>(null)
  const [confirm,ask] = useState(false)
  const [list,toggle] = useState(false)
  const [quest,setQuest] = useState<Series>('secret')
  const [size,setSize] = useState(1)
  const [message,setMessage] = useState('')
  const current = zones.find(z=>z.id===picked) ?? zones[0]
  const dirty = current.open && amount!==null && current.occupancy!==amount
  const original = ZONES.find(z=>z.id===current.id)!.occupancy
  const selected = dirty ? {...current,occupancy:amount,
    free:Math.max(0,baselineFree({...current,occupancy:amount})-current.reserved)} : current
  const scenario = zones.map(z=>z.id===selected.id ? selected:z)
  const station = preview(scenario,quest,size)
  const before = dirty ? preview(zones,quest,size) : undefined
  const previous = before && before.zone!==station?.zone ? zones.find(z=>z.id===before.zone)?.name : undefined
  const heat = band(selected)
  const projected = selected.open ? loadPercent(selected) : 0
  function choose(id:string) {
    if (busy) return
    if(id!==current.id) {
      edit(null); ask(false); pick(id); setMessage('')
    }
    toggle(false)
  }
  function change(n:number|null) {
    setMessage(''); ask(false); edit(n)
  }
  async function commit(change:Adjustment) {
    setMessage('')
    const saved=await update(change)
    if(saved) {
      edit(null); ask(false)
      setMessage(change.action==='capacity' ? 'Ocupare actualizată în sesiune' : change.open ? 'Zonă redeschisă' : 'Zonă închisă')
    }
  }
  const selection={zones:scenario,selected:selected.id,choose}
  return <div className={s.layout}>
    <section className={s.scene} aria-label="Harta aglomerației">
      <div className={s.view}>
        {!list && <Drawing {...selection} target={station?.zone}/>}
        <div className={s.top}>
          <div className={s.switcher}>
            <button aria-pressed={!list} onClick={()=>toggle(false)}><MapIcon size={16}/>Hartă</button>
            <button aria-pressed={list} onClick={()=>toggle(true)}><List size={16}/>Listă</button>
          </div>
          <div className={s.count} data-alert={stale||dirty}>
            {stale ? 'Date neactualizate' : dirty ? 'Previzualizare' : zones.length+' zone'}
          </div>
        </div>
        {list && <AllZones {...selection}/>}
      </div>
      <div className={s.legend}>
        {Object.entries(levels).map(([id,[,name,range]])=>
          <div key={id} style={tint(id as Band)}><i/>{name} <span>{range}</span></div>)}
      </div>
    </section>
    <aside className={s.details}>
      <section className={s.zone} data-zone={selected.id} style={tint(heat)}>
        <label className={s.picker}>
          <select aria-label="Alege zona" value={current.id} disabled={busy} onChange={e=>choose(e.target.value)}>
            {[...zones].sort((a,b)=>a.name.localeCompare(b.name,'ro')).map(z=><option key={z.id} value={z.id}>{z.name}</option>)}
          </select>
          <ChevronDown size={19}/>
        </label>
        <div className={s.load}>
          <strong>{textFor(selected)}</strong>
          <span><i/>{selected.open ? levels[heat][1] : 'Indisponibil'}</span>
        </div>
        <div className={s.meter}><div style={{width:projected+'%'}}/></div>
        <div className={s.numbers}>
          <span><b>{selected.free}</b> din {selected.capacity} libere</span>
          <span><b>{selected.reserved}</b> {selected.reserved===1?'rezervat':'rezervate'}</span>
        </div>
        {selected.open && <>
          <div className={s.setting}>Ocupare simulată <b>{selected.occupancy}%</b></div>
          <input type="range" min="0" max="100" step="1" value={selected.occupancy} aria-label={'Ocupare · '+selected.name}
            aria-valuetext={selected.occupancy+'%'} disabled={busy} onChange={e=>change(Number(e.target.value))}/>
          <div className={s.actions}>
            <button onClick={()=>change(original)} disabled={busy||selected.occupancy===original} aria-label={'Valoarea inițială '+original+'%'}><RotateCcw size={14}/>{original}%</button>
            <button onClick={()=>change(100)} disabled={busy||selected.occupancy===100}>100%</button>
            <button onClick={()=>commit({action:'capacity',zone:current.id,occupancy:selected.occupancy})} disabled={!dirty||busy||stale}>Aplică</button>
          </div>
        </>}
        {confirm && <p>Închiderea anulează rezervările active din această zonă.</p>}
        <div className={s.status}>
          {dirty ? <button onClick={()=>change(null)} disabled={busy}>Anulează modificarea</button> :
            confirm ? <button onClick={()=>ask(false)} disabled={busy}>Renunță</button> :
            message ? <span role="status"><Check size={14}/>{message}</span> : <span>Doar în sesiunea ta</span>}
          <button className={s.open} disabled={busy||stale||dirty} onClick={()=>{
            if(current.open && !confirm)ask(true)
            else void commit({action:'opening',zone:current.id,open:!current.open})
          }}>{current.open ? confirm ? 'Confirmă închiderea' : 'Închide zona' : 'Redeschide zona'}</button>
        </div>
      </section>
      <Suggestion previous={previous} zones={scenario} station={station} quest={quest} size={size} onQuest={setQuest} onSize={setSize} choose={choose}/>
    </aside>
  </div>
}
