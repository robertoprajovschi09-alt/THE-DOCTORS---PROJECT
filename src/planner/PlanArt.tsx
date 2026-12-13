import { CakeSlice, CupSoda, MapPin, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { findPlace } from '../map/directory'
import { IcArrowRight } from '../ui/icons'
import type { Visit } from './itineraries'
import s from './PlanArt.module.css'

function Mascot() {
  return (
    <svg className={s.mascot} viewBox="0 0 145 106" fill="none" stroke="#101010" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <g transform="translate(17 3) scale(.86) rotate(-13 62 60)">
        <circle cx="64" cy="65" r="42" stroke="none" fill="#111" />
        <circle cx="62" cy="59" r="42" fill="#fffdf2" />
        <path d="M25 42h74l-2 4H94C94 70 66 66 65 47h-5C59 68 31 68 30 46h-5Z" fill="#111" />
        <path stroke="#fff" d="m43 49-4 5m41-5-4 5" />
        <path d="M51 71q12 11 22 0" />
      </g>
      <path transform="rotate(-25 70 58)" d="M37 43C-2 47-8 66 44 71C78 76 129 69 134 56C137 48 124 43 107 42L107 48C129 54 110 62 72 62C20 62 12 53 37 49Z" fill="#ff95cc" strokeWidth="2.8" />
      <g strokeWidth="2.3" fill="#fffdf2">
        <path d="M15 14L18 24 28 27 18 30 15 40 12 30 2 27 12 24Z" />
        <path d="M121 60L124 70 134 73 124 76 121 86 118 76 108 73 118 70Z" />
        <path d="M97 5L99 11 105 13 99 15 97 21 95 15 89 13 95 11Z" />
      </g>
      <circle cx="40" cy="90" r="4" fill="#fffdf2" strokeWidth="2.6" />
    </svg>
  )
}

type EntryProps = { stop?: Visit; size: number; warning?: string }

export function SponsorTag() {
  return <span className={s.sponsor}>Sponsorizat</span>
}

export function EntryCard({ stop, size, warning }: EntryProps) {
  const people = size === 1 ? '1 persoană' : size + ' persoane'
  const title = stop ? stop.time + ' · ' + (findPlace(stop.pin)?.short ?? stop.place) : 'Fă-mi planul'
  const summary = stop ? people + ' · ' + (stop.cost ? stop.cost + ' lei în total' : 'Gratuit') : 'Trei trasee pentru seara ta.'
  return (
    <div className={s.wrap}>
      <Link to={stop && !warning ? '/map/plan' : '/plan'} className={s.card} data-next={!!stop || !!warning} data-warning={!!warning}>
        <div>
          <strong>{warning || title}</strong>
          <span>{warning ? 'Vezi alternativele pentru grupul tău.' : summary}</span>
          {stop?.sponsorship && !warning && <SponsorTag/>}
          <em>{warning ? 'Vezi planul' : stop ? 'Vezi traseul' : 'Începe'} <IcArrowRight size={15} /></em>
        </div>
        <Mascot />
      </Link>
    </div>
  )
}

// Several dishes share a single map pin. Use the actual menu item for its stamp.
const menuIcons: Record<string, LucideIcon> = {
  fresh: CupSoda, smoothie: CupSoda, lemonade: CupSoda, cake: CakeSlice,
}

function Illustration({ station, icon: Icon }: { station: string; icon: LucideIcon }) {
  switch (station) {
    case 'basket': return (
      <g transform="rotate(-24 29 29)">
        <circle cx="29" cy="29" r="19.5" fill="#ffcc5e" />
        <path d="M10 29h38M29 10v38M16 15q14 14 0 28M42 15q-14 14 0 28" fill="none" />
      </g>
    )
    case 'chicken': return (
      <>
        <path fill="#ffcc5e" d="m17 34-6-18 6-2 8 19zm6 1-3-24h6l4 24zm5 0 3-21 7 1-2 20zm6 1 7-18 6 2-6 17z" />
        <path fill="#ff95cc" d="m12 25 5 22h23l6-22q-16 9-34 0Z" />
        <path d="M24 37q4 6 10 0" fill="none" />
      </>
    )
    case 'museum': return <path fill="#fffdf2" d="M9 23 29 10l20 13v4H9Zm5 4v15h6V27zm12 0v15h6V27zm12 0v15h6V27zM10 43h38v5H10Z" />
    case 'pizza': return (
      <g transform="rotate(16 29 29)">
        <path d="m12 18 18 31 16-32q-14-10-34 1" fill="#ffcc5e" />
        <path d="M12 21C5 23 5 14 12 12Q29 4 46 12C53 14 50 22 45 20Q29 13 12 21Z" fill="#fffdf2" />
        <g fill="#ff95cc">
          <circle cx="23" cy="24" r="3.9" /><circle cx="36" cy="24" r="3.9" /><circle cx="29" cy="35" r="3.5" />
        </g>
      </g>
    )
    case 'waffle': return (
      <g transform="rotate(-15 29 29)">
        <rect x="13" y="13" width="32" height="32" rx="6" fill="#ffcc5e" />
        <path d="M21 13v32m8-32v32m8-32v32M13 21h32m-32 8h32m-32 8h32" fill="none" strokeWidth="1.6" />
        <rect x="23" y="22" width="11" height="10" rx="2" fill="#fffdf2" />
      </g>
    )
    case 'roller': return (
      <>
        <path fill="#a3deff" d="M12 12h16l3 13q17 0 17 12H12Z" />
        <path d="M12 32h34M24 18h5m-4 5h5m-3 5h6" />
        <circle cx="20" cy="43" r="5" fill="#ffcc5e" /><circle cx="39" cy="43" r="5" fill="#ffcc5e" />
      </>
    )
    case 'padel': return (
      <>
        <g transform="rotate(36 29 29)">
          <rect x="26" y="31" width="6" height="21" rx="2" fill="#fffdf2" />
          <ellipse cx="29" cy="21" rx="12" ry="15" fill="#a3deff" />
          <path d="M24 16h.1m5 0h.1m5 0h.1M24 22h.1m5 0h.1m5 0h.1M26 28h.1m5 0h.1" />
        </g>
        <circle cx="40" cy="41" r="5" fill="#ffcc5e" />
      </>
    )
    case 'zip': return (
      <>
        <path d="M6 11l46 14M26 17l-3 12m3-12 5 13m0 0-5 9-11-3-7 6m18-3-7 8-6 2" fill="none" strokeWidth="3" />
        <circle cx="26" cy="17" r="4" fill="#ffcc5e" /><circle cx="36" cy="27" r="6" fill="#fffdf2" />
      </>
    )
    default: return (
      <>
        {/* Paint the outline last so filled shapes never hide the inner details. */}
        <Icon x={9} y={10} size={40} stroke="none" fill="#fffdf2" />
        <Icon x={9} y={10} size={40} strokeWidth={1.6} color="#101010" />
      </>
    )
  }
}

export function StopArt({ stop }: { stop: Visit }) {
  const place = findPlace(stop.pin)
  const background = place?.group === 'food' ? '#a3deff' : place?.group === 'play' && stop.station !== 'museum' ? '#ff95cc' : '#ffcc5e'
  return (
    <svg className={s.stamp} width="48" height="48" viewBox="0 0 58 58" stroke="#101010" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="58" height="58" rx="14" stroke="none" fill={background} />
      <Illustration station={stop.station} icon={menuIcons[stop.station] ?? place?.Icon ?? MapPin} />
      <path d="m46 4 1.8 5.2L53 11l-5.2 1.8L46 18l-1.8-5.2L39 11l5.2-1.8Z" fill="#fff" strokeWidth="1.7" />
    </svg>
  )
}
