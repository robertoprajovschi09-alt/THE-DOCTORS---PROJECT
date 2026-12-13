import { memo, useLayoutEffect } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, ArrowRight, Check, ChevronRight } from 'lucide-react'
import { findPlace } from '../map/directory'
import { Sites } from '../map/Sites'
import { Terrain } from '../map/Terrain'
import { SPOTS, walkingPath, type Point } from '../map/walk'
import { Button } from '../ui/Button'
import type { Itinerary, Visit } from './itineraries'
import { SponsorTag, StopArt } from './PlanArt'
import s from './RouteView.module.css'

type Props = {
  plan: Itinerary
  index: number
  size?: number
  warning?: string
  onAdvance(): void
  onPlan(): void
}

const price = (stop: Visit) => stop.cost ? stop.cost.toLocaleString('ro-RO') + ' lei' : 'Gratuit'
const name = (stop: Visit) => findPlace(stop.pin)?.short ?? stop.place
const shortNames: Record<string, string> = {
  museum: 'Muzeu', stage: 'Scenă', gaming: 'Gaming', rink: 'Role', beach: 'Apus', neon: 'Neon',
}
const width = 354, height = 318

// Project both walks into one frame. Labels stay readable when the stops are far apart.
function projection(points: Point[]) {
  const x = points.map(p => p[0]), y = points.map(p => p[1])
  const dx = Math.max(...x) - Math.min(...x), dy = Math.max(...y) - Math.min(...y)
  const scale = Math.min(1.15, (width - 100) / dx, (height - 110) / dy)
  const left = (width - dx * scale) / 2 - Math.min(...x) * scale
  const top = (height - dy * scale) / 2 - Math.min(...y) * scale
  const project = ([a,b]: Point): Point => [a * scale + left, b * scale + top]
  return { project, transform: `translate(${left} ${top}) scale(${scale})` }
}

type Box = { x: number; y: number; w: number; h: number }
function labelsFor(pins: { point: Point; label: string; start: boolean }[]) {
  const boxes: Box[] = pins.map(({point:[x,y]}) => ({ x, y, w: 22, h: 22 }))
  return pins.map(({point:[x,y], label, start}) => {
    const w = Math.ceil(label.length * 7.7) + 16
    const cx = Math.max(w/2 + 5, Math.min(width - w/2 - 5, x))
    const offsets = start ? [28,-28] : [-28,28]
    const positions = [
      ...offsets.map(d => ({x:cx, y:y+d})),
      { x:x-w/2-14, y }, { x:x+w/2+14, y },
      ...offsets.map(d => ({x:cx, y:y+d*1.78})),
    ]
    const position = positions.find(p => p.x > w/2 && p.x < width-w/2 && p.y > 12 && p.y < height-12 &&
      boxes.every(b => Math.abs(b.x-p.x) >= (b.w+w)/2+1 || Math.abs(b.y-p.y) >= (b.h+24)/2+1))
    const box = { ...(position ?? positions[0]), w, h:24 }
    boxes.push(box)
    return { ...box, label }
  })
}

const RouteMap = memo(function RouteMap({ from, to, next }: { from: string; to: string; next?: string }) {
  const legs = [walkingPath(from, to)]
  if (next) legs.push(walkingPath(to, next))
  const ids = [...new Set([to, next, from].filter((id): id is string => !!id && Object.hasOwn(SPOTS, id)))]
  const { project, transform } = projection([...legs.flat(), ...ids.map(id => SPOTS[id])])
  const points = legs.map(path => path.map(project).join(' '))
  const pins = ids.map(id => {
    const start = id === from && id !== to
    const label = start ? 'Start' : shortNames[id] ?? findPlace(id)?.short ?? id
    return { point: project(SPOTS[id]), label, start }
  })
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={s.map} aria-hidden="true">
      <g transform={transform}>
        <Terrain />
        <Sites />
      </g>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {points.map((path,i) => <polyline key={i} points={path} stroke="white" strokeWidth="9" />)}
        <polyline points={points[0]} stroke="#141221" strokeWidth="5.5" />
        {points[1] && <polyline points={points[1]} stroke="#e54197" strokeWidth="5" strokeDasharray="5 7" />}
      </g>
      {pins.map(({point:[x,y],start},i) =>
        <circle key={ids[i]} cx={x} cy={y} r="8" fill={start ? 'var(--blue)' : 'var(--pink)'} stroke="#101010" strokeWidth="2.5"/>)}
      {labelsFor(pins).map(({x,y,w,h,label},i) => (
        <g key={ids[i]} transform={`translate(${x} ${y})`}>
          <rect x={-w/2} y={-h/2} width={w} height={h} rx="7" fill="#101010"/>
          <text y="4.3" textAnchor="middle" fill="#fff" fontSize="12.5" fontWeight="830">{label}</text>
        </g>
      ))}
    </svg>
  )
})

export function RouteView({ plan, index, size, warning, onAdvance, onPlan }: Props) {
  const previous = plan.stops[index-1], current = plan.stops[index], next = plan.stops[index+1]
  const origin = previous?.pin ?? 'promenada'
  const unavailable = warning || (!current || !Object.hasOwn(SPOTS, current.pin) ? 'Alege o oprire din plan.' : '')
  useLayoutEffect(() => { window.scrollTo(0,0) }, [index])
  return (
    <main className={s.page}>
      <header className={s.heading}>
        <button onClick={onPlan} aria-label="Înapoi la plan"><ArrowLeft size={19}/></button>
        Traseul tău
        <span>Hartă demo</span>
      </header>
      {unavailable ? <p role="status" className={s.warning}>{unavailable}</p> : <>
        <h1 aria-live="polite">Spre <span>{name(current)}</span></h1>
        <Link className={s.preview} to={`/map?pin=${current.pin}&from=${origin}`} aria-label={`Deschide harta spre ${current.place}`}>
          <RouteMap from={origin} to={current.pin} next={next?.pin}/>
        </Link>
        <p className={s.caption}>{previous ? 'Plecare de la ' + name(previous) : 'Plecare din Promenadă'} · Traseu orientativ</p>
        <section className={s.stop}>
          <div className={s.icon}><StopArt stop={current}/></div>
          <div className={s.details}>
            <time>{current.time}{current.sponsorship && <SponsorTag/>}</time>
            <div className={s.cost}><strong>{name(current)}</strong><b>{price(current)}</b></div>
            <p>{current.what}{size ? ' · ' + (size === 1 ? '1 persoană' : size + ' persoane') : ''}</p>
          </div>
        </section>
        <button className={s.advance} onClick={onAdvance}>
          {next ? <><span>Apoi, {next.time} · {name(next)} · {price(next)}{next.sponsorship && <> · Sponsorizat</>}</span><b>Continuă <ChevronRight size={16}/></b></>
            : <><span>Ultima oprire</span><b>Încheie traseul <Check size={16}/></b></>}
        </button>
      </>}
      <Button className={s.view} onClick={onPlan}>Vezi planul <ArrowRight size={20}/></Button>
      <Link to="/" className={s.home}>Înapoi la Acasă</Link>
    </main>
  )
}

export default RouteView
