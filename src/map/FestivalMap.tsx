import { memo, useMemo, type CSSProperties } from 'react'
import { Focus, Minus, Plus, QrCode, Scan } from 'lucide-react'
import { Terrain } from './Terrain'
import { Sites } from './Sites'
import { screenLabel } from '../adventures/venue'
import type { Zone } from '../passport/types'
import { GROUPS, type Place } from './directory'
import { SPOTS, walkingPath, type Point } from './walk'
import { qrColor, qrKind, qrName, type QrKind } from './qrPoints'
import { useCamera } from './useCamera'
import s from './Map.module.css'

export function Wordmark() {
  return <svg viewBox="0 0 319 54" fill="none" stroke="currentColor" strokeWidth="10.6" strokeLinecap="round" strokeLinejoin="round" aria-label="Nibiru" role="img">
    <path d="M6 48V6L58 48V6 M80 6V48 M102 6H146C161 6 161 26 146 26H102V48H147C162 48 162 26 146 26 M179 6V48 M201 48V6H242C257 6 257 28 242 28H224L252 48 M269 6V28C269 54 313 54 313 28V6"/>
  </svg>
}

const Illustration = memo(function Illustration() {
  return <svg className={s.illustration} width="1741" height="913" viewBox="0 0 1741 913" aria-hidden="true">
    <Terrain />
    <Sites />

  </svg>
})
type Pin = { place: Place; x: number; y: number; members: Point[]; label: boolean }
function pinsFor(places: Place[], x: number,y: number,k: number, picked?: Place, start?: Place) {
  const pins: Pin[] = []
  const compact = k < .69
  const gap = compact ? 34 : 40
  const preferred = [picked,start].filter((p):p is Place=>!!p)
  const rest = start ? [] : places.filter(p=>p !== picked)
  for (const p of [...preferred,...rest]) {
    const pt = SPOTS[p.id]
    const cx = x + pt[0]*k, cy = y + pt[1]*k
    if (!preferred.includes(p) && (cx < gap/2 || cy < gap/2 || cx > window.innerWidth-gap/2 || cy > window.innerHeight-gap/2)) continue
    const existing = pins.find(c=>Math.hypot(c.x-cx,c.y-cy)<gap)
    if (existing && !preferred.includes(p)) {
      if (existing.place !== picked) existing.members.push(pt)
      continue
    }
    pins.push({place:p, x:cx, y:cy, members:[pt],label:false})
  }
  // Prefer landmark names, then fill open space with secondary labels.
  const rects = pins.map(p=>[p.x-gap/2,p.y-gap/2-5,p.x+gap/2,p.y+gap/2])
  const width = window.innerWidth, height = window.innerHeight
  const maxLabels = k > 1.15 || places.length < 10 ? 32 : compact ? 6 : 14
  let labels = 0
  for (const pin of pins) {
    if (pin.members.length > 1 || labels>=maxLabels) continue
    const {x:cx,y:cy,place:p} = pin
    if ((cx<0 || cy<0 || cx>width || cy>height) && !preferred.includes(p)) continue
    const hw = p.short.length*(compact?3.15:3.85) + 10
    const y0 = cy + gap/2
    const hit = rects.some(([a,b,c,d]) => cx+hw>a && cx-hw<c && y0+22>b && y0<d)
    if (!preferred.includes(p) && (hit || cx<hw || cx+hw>width || p.id.startsWith('wc'))) continue
    pin.label = true
    labels++
    rects.push([cx-hw,y0,cx+hw,y0+24])
  }
  return pins
}
type Props = {
  places: Place[]
  selected?: Place
  from?: Place
  filtering: boolean
  qr?:QrKind
  target?:string
  gps?:{here?:string;zones:Zone[];busy:boolean}
  onSelect: (p:Place)=>void
  onClear: ()=>void
  hidden: boolean
}
export function FestivalMap({places,selected,from,filtering,qr,target,gps,onSelect,onClear,hidden}: Props) {
  const route = useMemo(()=>selected && from ? walkingPath(from.id,selected.id) : [],[selected,from])
  const focus = route.length ? route : selected ? [SPOTS[selected.id]] : filtering ? places.map(p=>SPOTS[p.id]) : []
  const refreshKey = [gps?.here,selected?.id,from?.id,filtering,qr,...places.map(p=>p.id)].join('/')
  const {canvas,frame,cam,reset,zoom,moved,fit,controls,dragging} = useCamera(focus,!!selected,refreshKey,onClear)
  const {x,y,k} = cam
  const width = window.innerWidth
  const brandScale = width < 800 ? .7 : 1
  const brandX = x + (width < 800 ? 1195 : 1254)*k
  const brandY = y + (width < 800 ? 78 : 62)*k
  const brandFits = brandX+320*k*brandScale<width-7 && brandX>0 && brandY>=0
  // Reserve the first slot in a cluster for the accepted stop or a start screen.
  const ordered=useMemo(()=>{
    const priority=(p:Place)=>p.id===gps?.here?-1:p.id===target?0:qrKind(p.id,qr)==='start'?1:2
    return [...places].sort((a,b)=>priority(a)-priority(b))
  },[places,target,qr,gps?.here])
  const pins = k && !hidden ? pinsFor(ordered,x,y,k,selected,from) : []
  return <>
    <div ref={frame} className={s.frame} aria-hidden="true"/>
    <div className={s.canvas} tabIndex={0} role="region" aria-label="Hartă interactivă Nibiru" ref={canvas}
      {...controls} inert={hidden} aria-hidden={hidden} data-moving={dragging}
      onClick={e=>{ if (!moved.current && e.target===e.currentTarget && selected) onClear() }}>
      <div className={s.paper} style={{transform:'translate3d('+x+'px,'+y+'px,0) scale('+k+')'}}>
        <Illustration/>
      </div>
      {brandFits && <div className={s.logo} style={{transform:'translate3d('+brandX+'px,'+brandY+'px,0) scale('+k*brandScale+')'}} aria-hidden="true">
        <Wordmark /><span>Hartă interactivă</span>
      </div>}
      {route.length>1 && <svg className={s.route} aria-hidden="true" width="100%" height="100%">
        <g fill="none" strokeLinejoin="round" strokeLinecap="round">
          <polyline points={route.map(([a,b])=>[x+a*k,y+b*k]).join(' ')} stroke="white" strokeWidth="10"/>
          <polyline points={route.map(([a,b])=>[x+a*k,y+b*k]).join(' ')} stroke="#4f2dc7" strokeWidth="6"/>
          <polyline points={route.map(([a,b])=>[x+a*k,y+b*k]).join(' ')} stroke="#e6c6ff" strokeWidth="2.8" strokeDasharray="1 13"/>
        </g>
      </svg>}
      {pins.map(({place:p, x:px, y:py, members, label})=>{
        const group = members.length>1 && gps?.here!==p.id
        const reading=gps?.zones.find(z=>z.id===p.id)
        const here=gps?.here===p.id
        const kind=gps?undefined:from===p?(qrKind(p.id)==='start'?'start':undefined):qrKind(p.id,qr,target)
        const showQr=!!kind&&(!!qr || kind==='start' || target===p.id || selected===p)
        const title = group ? 'Mărește grupul de ' + members.length + ' locații' : gps ? (here?'Ești aici · ':'Mută la ')+screenLabel(p.id)+' · '+reading?.occupancy+'%' : p.title+(kind?' · '+qrName[kind]:'')
        const active = selected === p
        const origin = from === p
        const color = gps ? here?'#171420':group?'#402761':!reading?.open || p.id==='stage'?'#626576':reading.occupancy>50?'#bd2944':'#087557'
          : showQr ? qrColor[kind] : group ? '#402761' : origin ? '#16131d' : GROUPS[p.group].color
        const accessible = px>=0 && py>0 && px<=window.innerWidth && py<=window.innerHeight
        return <button key={p.id} type="button" className={s.pin} data-id={p.id} data-here={here||undefined} disabled={gps?.busy}
          data-qr={showQr?kind:undefined} data-mini={k<.69} data-active={active} data-group={group} data-origin={origin}
          aria-label={title} aria-pressed={active} tabIndex={accessible ? 0 : -1}
          style={{'--tone':color,transform:'translate3d('+px+'px,'+py+'px,0)'} as CSSProperties}
          onClick={e=>{
            if (moved.current && e.detail) return
            if (group || (here && members.length>1)) fit(members)
            else if (active || origin) reset()
            else onSelect(p)
          }}>
          <span className={s.dot}>{group ? members.length : reading ? reading.occupancy+'%' : showQr ? <QrCode size={18} strokeWidth={2.6}/> : origin ? <span className={s.start}/> : <p.Icon size={18} strokeWidth={2.25}/>}
            {kind&&!showQr&&!group&&!origin&&<span className={s.qrMark} aria-hidden="true"><QrCode/></span>}
          </span>
          {!group && <span className={s.pinLabel} style={from ? {marginLeft:Math.max(0, p.short.length*3.8+10-px) - Math.max(0, px+p.short.length*3.8+10-width)} : undefined} data-show={label||here} data-above={!!from && (origin ? SPOTS[from.id][1]<SPOTS[selected!.id][1]-22 : SPOTS[p.id][1]<SPOTS[from.id][1]-22)}>{here?'Ești aici':gps && p.id==='south'?'Promenada Sud':origin ? 'Plecare' : p.short}</span>}
        </button>
      })}
    </div>
    {!hidden && <div className={s.controls}>
      <div>
        <button aria-label="Mărește harta" disabled={k>=3.8} onClick={()=>zoom(1.48)}><Plus/></button>
        <button aria-label="Micșorează harta" disabled={k<=.175} onClick={()=>zoom(1/1.48)}><Minus/></button>
      </div>
      <div>
        <button aria-label="Încadrează toate punctele" title="Toată harta" onClick={()=>fit(Object.values(SPOTS))}><Scan/></button>
        <button aria-label="Recentrează harta" title="Recentrează" onClick={reset}><Focus/></button>
      </div>
    </div>}
  </>
}

