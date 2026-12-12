import { QuestScreen, DemoFinishScreens } from './QuestScreen'
import { screens } from '../adventures/venue'
import { lazy, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { ArrowLeft, ArrowUpRight, Check, Copy, LayoutDashboard, Printer, QrCode, RefreshCw, X, Activity } from 'lucide-react'
import { RomaniaClock } from '../ui/RomaniaClock'
import { romaniaTime } from '../ui/romaniaTime'
import { usePrefs } from '../ui/prefs'
import { STATIONS } from '../adventures/quests'
import { getProgress } from '../passport/progress'
import HeatMap, { type Adjustment } from './HeatMap'
import { Wordmark } from '../map/FestivalMap'
import type { Dashboard } from '../passport/types'
import Code from './Code'
import Posters, { type Poster } from './Posters'
import s from './Operator.module.css'
import Presentation from './Presentation'
import presentation from './Presentation.module.css'

const Crowd = lazy(() => import('./crowd/Crowd'))
const base = window.location.origin + '/#/'
function stationPosters(en: boolean): Poster[] {
  const items: Poster[] = []
  for (const station of STATIONS) {
    if (!station.code) continue
    const secret = station.quest === 'secret'
    items.push({
      series: secret ? 'Secret Planet' : 'Summer Dump', name: station.name,
      code: station.code, href: base + 'scan/' + station.code,
      message: secret
        ? (en ? 'Scan to confirm this clue for Secret Planet.' : 'Scanează și confirmă indiciul din Secret Planet.')
        : (en ? 'Scan to confirm this summer photo spot.' : 'Scanează și bifează un loc din albumul verii.'),
    })
  }
  return items
}

type Issue = { code: string; expires: number }
type Change = Adjustment | { action: 'issue'; station: string }

async function request<T>(body?: Change): Promise<T> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 12000)
  try {
    const response = await fetch('/api/operator', {
      ...body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
      credentials: 'same-origin', cache: 'no-store', signal: controller.signal,
    })
    const result = await response.json()
    if (!response.ok || !result.ok) throw new Error(result.error || 'Operațiune nereușită. Încearcă din nou.')
    return result.data
  } catch (e) {
    if (e instanceof Error && e.name === 'Error') throw e
    throw new Error('Panoul nu răspunde. Verifică internetul și încearcă din nou.')
  } finally { window.clearTimeout(timer) }
}

function Room({ room }: { room: string }) {
  const href = base + 'room/' + room
  const [copied, setCopied] = useState(false)
  const [fallback, setFallback] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(href)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch { setFallback(true) }
  }
  return <section className={s.room}>
    <div>
      <span className={s.eyebrow}>Sesiune demo</span>
      <h2>{room}</h2>
      <p>Scanează cu telefonul ca să testezi recomandările în această sesiune.</p>
      <button onClick={copy}>{copied ? <Check size={16}/> : <Copy size={16}/>}{copied ? 'Link copiat' : 'Copiază linkul'}</button>
      {fallback && <input readOnly aria-label="Linkul sesiunii" value={href} onFocus={e => e.currentTarget.select()} />}
    </div>
    <a className={s.ticket} href={href} aria-label="Deschide sesiunea pe acest dispozitiv">
      <Code href={href} label={room}/>
      Deschide <ArrowUpRight size={14}/>
    </a>
  </section>
}

const unique = STATIONS.filter(st => !st.code)
const groups = [
  { id: 'beat', label: 'Beat the Game', text: 'Emite codul după finalizarea probei.' },
  { id: 'taste', label: 'Taste the World', text: 'Emite un cod pentru fiecare produs eligibil de pe bon.' },
  { id: 'worlds', label: '3 Days, 3 Worlds', text: 'Confirmă participarea la spectacol.' },
]

function Receipt({ issued, name }: { issued: Issue; name: string }) {
  const panel = useRef<HTMLDivElement>(null)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    panel.current?.scrollIntoView({ block: 'nearest' })
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const seconds = Math.ceil((issued.expires - now) / 1000)
  const href = base + 'scan/' + issued.code
  if (seconds <= 0) return <p role="status">Cod expirat. Generează alt cod pentru confirmare.</p>
  return <div ref={panel} className={s.receipt}>
    <span className={s.eyebrow}>{name}</span>
    <Code href={href} label={name}/>
    <output>{issued.code}</output>
    <small>O singură utilizare · <span role="timer">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span></small>
    <a href={href}>Deschide pe acest dispozitiv <ArrowUpRight size={14}/></a>
  </div>
}

function Issuer() {
  const [station, setStation] = useState(unique[0])
  const [issued, setIssued] = useState<Issue | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function issue() {
    if (busy) return
    setBusy(true)
    setIssued(null)
    setError('')
    try {
      setIssued(await request<Issue>({ action: 'issue', station: station.id }))
    } catch (e) { setError((e as Error).message) }
    finally { setBusy(false) }
  }
  return <section className={s.issuer}>
    <div className={s.sectionTitle}><h2>Validare la stand</h2><QrCode size={23}/></div>
    <label>Activitate sau produs
      <select value={station.id} disabled={busy} onChange={event => {
        setStation(unique.find(st => st.id === event.target.value)!)
        setIssued(null)
        setError('')
      }}>
        {groups.map(g => <optgroup key={g.id} label={g.label}>
          {unique.filter(st => st.quest === g.id).map(st => <option key={st.id} value={st.id}>{st.name}</option>)}
        </optgroup>)}
      </select>
    </label>
    <p>{groups.find(g => g.id === station.quest)?.text} Codul poate fi folosit de primul vizitator care îl validează.</p>
    <button className={s.cta} disabled={busy} onClick={issue}>
      {busy ? 'Se generează…' : 'Generează cod unic'}
    </button>
    {error && <p role="alert">{error}</p>}
    {issued && <Receipt key={issued.code} issued={issued} name={station.name}/>}
  </section>
}

function Counter({ total, label }: { total: number; label: string }) {
  return <div><strong>{total}</strong><span>{label}</span></div>
}

// Keep session controls available in source without mounting them during the presentation.
export function SessionBoard() {
  const [data, setData] = useState<Dashboard | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const revision = useRef(0)
  const writing = useRef(false)
  const ready = useRef(false)
  const reading = useRef(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const [stamp, setStamp] = useState('')
  function receive(next: Dashboard) {
    setData(next)
    setStamp(romaniaTime(Date.now()))
    setError('')
  }
  async function refresh() {
    if (writing.current || reading.current || document.hidden) return
    reading.current = true
    const seq = ++revision.current
    try {
      if (!ready.current) {
        await getProgress()
        ready.current = true
      }
      const next = await request<Dashboard>()
      if (seq === revision.current) receive(next)
    } catch (e) {
      if (seq === revision.current) {
        ready.current = false
        setError((e as Error).message)
      }
    } finally { reading.current = false }
  }
  useEffect(() => {
    const initial = window.setTimeout(refresh, 0)
    const timer = window.setInterval(refresh, 6000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearTimeout(initial)
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  async function setCapacity(change: Adjustment) {
    if (writing.current) return false
    writing.current = true
    revision.current++
    setBusy(true)
    try {
      receive(await request<Dashboard>(change))
      return true
    } catch (e) {
      setError((e as Error).message)
      return false
    } finally { writing.current = false; setBusy(false) }
  }
  const total = (key: 'offered' | 'accepted' | 'completed' | 'reserved') => data!.zones.reduce((sum,z)=>sum+z[key],0)
  return <>
    <div className={s.headline}>
      <div>
        <h1>Harta aglomerației</h1>
        <div className={s.clock}>
          <span>Simulare</span>
          {stamp && <><i data-error={!!error}/>{error ? 'Date neactualizate' : 'Actualizat la '+stamp+' · automat la 6 s'}</>}
          <button onClick={refresh} disabled={busy} aria-label="Actualizează datele"><RefreshCw size={14}/></button>
        </div>
      </div>
      {data && <button className={s.cta} onClick={()=>dialog.current?.showModal()} aria-haspopup="dialog">
        <QrCode size={18}/> Sesiune {data.room}
      </button>}
    </div>
    {error && <p role="alert">{error} <button onClick={refresh}>Reîncearcă</button></p>}
    {!data && !error && <p role="status">Se deschide sesiunea…</p>}
    {data && <>
      <HeatMap key={data.room} zones={data.zones} busy={busy} update={setCapacity} stale={!!error}/>
      <section className={s.summary} aria-label="Activitatea sesiunii">
        <div className={s.activity}><Activity size={21}/><strong>Activitatea sesiunii</strong></div>
        <Counter total={total('reserved')} label="Locuri rezervate acum" />
        <Counter total={total('offered')} label="Oferte" />
        <Counter total={total('accepted')} label="Acceptări" />
        <Counter total={total('completed')} label="Validări" />
      </section>
      <div className={s.tools}>
        <Room room={data.room}/>
        <Issuer/>
      </div>
      <p className={s.help}>
        Harta combină ocuparea simulată cu locurile rezervate temporar. La 90% sau mai mult, radarul caută întâi alte opriri.
        Schimbările se aplică noilor cereri din această sesiune. Confirmarea închiderii unei zone eliberează rezervările ei.
        Ofertele, acceptările și etapele validate se cumulează pe durata sesiunii.
      </p>
      <dialog ref={dialog} className={s.dialog} aria-label="Conectează un telefon">
        <button onClick={()=>dialog.current?.close()} aria-label="Închide codul QR"><X size={20}/></button>
        <Room room={data.room}/>
      </dialog>
    </>}
  </>
}

export default function Operator() {
  const en = usePrefs().lang === 'en'
  const { pathname, search } = useLocation()
  const showPosters = pathname.startsWith('/afise')
  const params = new URLSearchParams(search)
  const start = params.get('start')
  const simulate = !showPosters && params.get('demo') === '10000'
  if (simulate && start && start !== 'stage' && STATIONS.some(st => st.zone === start)) return <Crowd start={start}/>
  if(showPosters && params.get('demo')==='final')return <main className={s.page}><DemoFinishScreens/></main>
  if(showPosters && start && screens.includes(start))return <main className={s.page}><QuestScreen only={start}/></main>
  return <main className={showPosters ? s.page : s.page + ' ' + presentation.page}>
    <nav className={s.nav} aria-label="Instrumente demo">
      <Link to="/adventures" className={s.home} aria-label="Înapoi la Nibiru Quests"><Wordmark/><span><ArrowLeft size={15}/> Quests</span></Link>
      <span className={s.localTime}><span>Ora României</span><RomaniaClock/></span>
      <div>
        <NavLink to="/operator"><LayoutDashboard size={17}/> Operator</NavLink>
        <NavLink to="/afise"><Printer size={17}/> Afișe QR</NavLink>
      </div>
    </nav>
    {showPosters ? <><QuestScreen/><Posters items={stationPosters(en)} /></> : simulate ? <Crowd start={null}/> : <Presentation />}
  </main>
}
