import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { ArrowLeft, ArrowUpRight, Check, Copy, LayoutDashboard, Printer, QrCode, RefreshCw } from 'lucide-react'
import { STATIONS } from '../adventures/quests'
import { getProgress } from '../passport/progress'
import type { Dashboard, Occupancy } from '../passport/types'
import Code from './Code'
import Posters, { type Poster } from './Posters'
import s from './Operator.module.css'

const base = window.location.origin + '/#/'
const posters: Poster[] = [{
  series: 'Primul QR',
  name: 'Promenada',
  message: 'Scanează pentru prima ștampilă. Primești 50 XP și 10 monede.',
  href: base + 'misiune/promenada-p7x3k9',
  code: 'promenada-p7x3k9',
}]
for (const station of STATIONS) {
  if (!station.code) continue
  const secret = station.quest === 'secret'
  posters.push({
    series: secret ? 'Secret Planet' : 'Summer Dump', name: station.name,
    code: station.code, href: base + 'scan/' + station.code,
    message: secret ? 'Scanează și adună un fragment din planeta secretă.' : 'Scanează și bifează un loc din albumul verii.',
  })
}

type Issue = { code: string; expires: number }
type Change = { action: 'opening'; zone: string; open: boolean } | { action: 'capacity'; zone: string; occupancy: number } | { action: 'issue'; station: string }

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

function ZoneRow({ zone, update, busy }: { zone: Occupancy; update: (change: Change) => Promise<boolean>; busy: boolean }) {
  const [draft, setDraft] = useState<number | null>(null)
  const [error, setError] = useState('')
  const amount = draft ?? zone.occupancy
  const color = amount >= 90 ? 'var(--pink)' : amount >= 65 ? 'var(--yellow)' : '#9fe290'
  return <li data-zone={zone.id}>
    <div className={s.point}>
      <strong>{zone.name}</strong>
      <small>{zone.free} din {zone.capacity} locuri libere</small>
    </div>
    <div className={s.counts}>
      <Counter total={zone.offered} label="Oferte" />
      <Counter total={zone.accepted} label="Acceptări" />
      <Counter total={zone.completed} label="Validări" />
    </div>
    <button className={s.open} aria-label={`Program · ${zone.name}`} aria-pressed={zone.open} disabled={busy}
      onClick={async()=>{ if (await update({ action: 'opening', zone: zone.id, open: !zone.open })) setDraft(null) }}>
      {zone.open ? 'Deschis · Închide zona' : 'Închis · Redeschide zona'}
    </button>
    <div className={s.slider}>
      <input type="range" min="0" max="100" step="1" value={amount} aria-label={`Ocupare · ${zone.name}`} aria-valuetext={amount + '%'}
        disabled={busy} style={{ accentColor: color }} onChange={e => { setDraft(Number(e.target.value)); setError('') }}/>
      <strong>{amount}%</strong>
      <button disabled={busy || zone.occupancy === amount} onClick={async () => {
        setError('')
        if (await update({ action: 'capacity', zone: zone.id, occupancy: amount })) setDraft(null)
        else setError('Nu s-a salvat. Reîncearcă.')
      }}>Aplică</button>
    </div>
    {error && <p role="alert">{error}</p>}
  </li>
}

function Board() {
  const [data, setData] = useState<Dashboard | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const revision = useRef(0)
  const writing = useRef(false)
  const ready = useRef(false)
  async function refresh() {
    if (writing.current || document.hidden) return
    const seq = ++revision.current
    try {
      if (!ready.current) {
        await getProgress()
        ready.current = true
      }
      const next = await request<Dashboard>()
      if (seq === revision.current) {
        setData(next)
        setError('')
      }
    } catch (e) {
      if (seq === revision.current) {
        ready.current = false
        setError((e as Error).message)
      }
    }
  }
  useEffect(() => {
    const initial = window.setTimeout(refresh, 0)
    const timer = window.setInterval(refresh, 12000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearTimeout(initial)
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  async function setCapacity(change: Change) {
    if (writing.current) return false
    writing.current = true
    revision.current++
    setBusy(true)
    try {
      setData(await request<Dashboard>(change))
      setError('')
      return true
    } catch (e) {
      setError((e as Error).message)
      return false
    } finally { writing.current = false; setBusy(false) }
  }
  const total = (key: 'offered' | 'accepted' | 'completed') => data!.zones.reduce((sum, z) => sum + z[key], 0)
  return <>
    <div className={s.sectionTitle}>
      <h1>Panou operator</h1>
      <button onClick={refresh} disabled={busy} aria-label="Actualizează datele"><RefreshCw size={17}/></button>
    </div>
    {error && <p role="alert">{error} <button onClick={refresh}>Reîncearcă</button></p>}
    {!data && !error && <p role="status">Se deschide sesiunea…</p>}
    {data && <div className={s.board}>
      <div className={s.summary}>
        <Counter total={total('offered')} label="Oferte" />
        <Counter total={total('accepted')} label="Acceptări" />
        <Counter total={total('completed')} label="Validări" />
      </div>
      <aside className={s.sidebar}>
        <Room room={data.room}/>
        <Issuer/>
      </aside>
      <section className={s.zones}>
        <div className={s.sectionTitle}>
          <h2>Ocupare simulată</h2>
          <span className={s.eyebrow}>Actualizare · 12 s</span>
        </div>
        <p>Modifică procentul și apasă „Aplică”. Doar vizitatorii sesiunii primesc noile recomandări. Locurile libere țin cont de rezervări. Închiderea zonei eliberează locurile rezervate.</p>
        <p>Validările includ fiecare etapă distinctă, inclusiv scanările directe.</p>
        <ul>{data.zones.map(z => <ZoneRow key={z.id} zone={z} busy={busy} update={setCapacity}/>)}</ul>
      </section>
    </div>}
  </>
}

export default function Operator() {
  const { pathname } = useLocation()
  return <main className={s.page}>
    <nav className={s.nav} aria-label="Instrumente demo">
      <Link to="/adventures"><ArrowLeft size={18}/> Nibiru Quests <span>DEMO</span></Link>
      <div>
        <NavLink to="/operator"><LayoutDashboard size={17}/> Operator</NavLink>
        <NavLink to="/afise"><Printer size={17}/> Afișe QR</NavLink>
      </div>
    </nav>
    {pathname.startsWith('/afise') ? <Posters items={posters} /> : <Board />}
  </main>
}
