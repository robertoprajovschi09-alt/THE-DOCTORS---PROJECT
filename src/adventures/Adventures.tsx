import { getVisit } from '../visit/profile'
import { useQuestProfile } from '../passport/context'
import { endVisit, saveToday } from '../passport/experiences'
import { Milestone } from './Milestone'
import { identity, scopedKey, suffix } from '../demo/session'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { Clock3, Footprints, Ticket, Store, Users, ArrowLeft, ArrowUpRight, MapPin, Map as MapIcon, ChevronRight } from 'lucide-react'
import { IcArrowRight, IcCheck, IcPin, IcScan } from '../ui/icons'
import { sendAction, usePassport } from '../passport/progress'
import { usePrefs } from '../ui/prefs'
import { coinsFor } from '../passport/rules'
import type { Action, Progress, Series, Zone } from '../passport/types'
import { QUESTS, STATIONS, type Quest, type Station, type Win } from './quests'
import { Celebration } from './Celebration'
import { PassportBand, Rewards } from './Rewards'
import { Scanner } from './Scanner'
import { Collage } from './Collage'
import { band, loadPercent } from './traffic'
import { QuestArt } from './QuestArt'
import s from './Adventures.module.css'

const accent = (q: { color: string }) => ({ '--c': `var(--${q.color})` }) as CSSProperties
const stationById = (id?: string) => STATIONS.find(st => st.id === id)
const questById = (id?: string | null) => QUESTS.find(q => q.id === id)
const done = (p: Progress, id: Series) => p.stamps.some(entry => entry.id === id)
const stepsFor = (p: Progress, id: Series) => p.steps.filter(step => step.id === id)
const entrance = scopedKey('nibiru.adventures.view')
const inFestival = () => {
  const visit = getVisit()
  try { return JSON.parse(localStorage.getItem(entrance) || '{}').inNibiru ?? (!!identity || visit?.when === 'acum') }
  catch { return visit?.when === 'acum' || !!identity }
}
const top = () => window.scrollTo(0, 0)
type Preferences = { interest: string; size: number; freeOnly: boolean }
type Commands = {
  person: ReturnType<typeof useQuestProfile>['person']
  busy: boolean
  run: (a: Action) => void
  prefs: Preferences
  show: (id: Series | null) => void
  onCode: (code: string) => void
}

export default function Adventures() {
  const { person, visit, size, day, refresh: reread } = useQuestProfile()
  const en = usePrefs().lang === 'en'
  const { code, room } = useParams()
  const [query] = useSearchParams()
  const linked = room || code ? undefined : questById(query.get('quest'))
  const spot = linked && stationById(query.get('spot') ?? undefined)
  const navigate = useNavigate()
  const { progress, error, refresh, apply } = usePassport()
  const [entered, setEntered] = useState(inFestival)
  const [travelling, travel] = useState(false)
  const [gift, setGift] = useState(false)
  const [wins, setWins] = useState<Win[]>([])
  const [selection, select] = useState<Series | null>(null)
  const selected = linked?.id ?? selection
  const [pending, setPending] = useState('')
  const [notice, setNotice] = useState<{ text: string; bad?: boolean; key?: string }>()
  const [filters, setFilters] = useState<{ interest?: string; freeOnly: boolean }>({ freeOnly: false })
  const [manualSize, setManualSize] = useState<{ day: string; size: number }>()
  const [waiting, setWaiting] = useState<Extract<Action, { action: 'offer' }>>()
  const prefs: Preferences = {
    interest: filters.interest ?? (person ? 'profile' : ''), freeOnly: filters.freeOnly,
    size: manualSize?.day === day ? manualSize.size : size ?? 0,
  }
  function setPrefs(next: Preferences) {
    if (next.size && next.size !== prefs.size) {
      if (saveToday(suffix, visit, { size: next.size })) { setManualSize(undefined); reread() }
      else setManualSize({ day, size: next.size })
    }
    setFilters({ interest: next.interest, freeOnly: next.freeOnly })
  }
  const [action, setAction] = useState<Action['action']>()
  const sending = useRef(false)
  const inside = !!(room || code || entered || progress?.offer || (visit && linked))
  const expires = progress?.offer?.expires

  function enter(value: boolean) {
    if (!value) {
      endVisit(suffix, visit)
      setManualSize(undefined)
      setWaiting(undefined)
    }
    setEntered(value)
    try { localStorage.setItem(entrance, JSON.stringify({ inNibiru: value })) } catch { /* optional */ }
  }

  useEffect(() => {
    if (!travelling) return
    const t = window.setTimeout(() => {
      travel(false)
      enter(true)
      top()
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 180 : 2500)
    return () => window.clearTimeout(t)
  }, [travelling])

  useEffect(() => {
    if (!inside) return
    const read = () => { if (!sending.current) refresh() }
    const timer = window.setInterval(read, progress?.room ? 6000 : 20000)
    const expiry = expires && window.setTimeout(read, Math.max(1000, expires - Date.now() + 500))
    return () => { clearInterval(timer); clearTimeout(expiry) }
  }, [inside, expires, refresh, progress?.room])

  const show = (id: Series | null) => {
    select(id)
    setPending('')
    setNotice(undefined)
    if (room || code || query.has('quest') || query.has('spot')) navigate('/adventures', { replace: true })
    top()
  }

  async function run(a: Action) {
    if (!progress || sending.current) return
    if (a.action === 'offer' && !a.size && !progress.offer) {
      setWaiting(a)
      return
    }
    sending.current = true
    setAction(a.action)
    setNotice(undefined)
    try {
      const result = await sendAction(a.action === 'offer' && a.interest === 'profile' && person
        ? { ...a, priorities: person.quests } : a)
      apply(result)
      const changes = result.steps.filter(step => !progress.steps.some(old => old.id === step.id && old.step === step.step))
      const queue: Win[] = []
      const awarded = result.awarded.map(questById).filter((q): q is Quest => !!q)
      let xp = result.xp - awarded.reduce((n, q) => n + q.xp, 0)
      for (const q of awarded) {
        const completion = result.stamps.find(item => item.id === q.id)
        if (!completion) continue
        queue.push({ quest: q, fromXp: xp, toXp: xp + q.xp, earnedAt: completion.earnedAt,
          station: changes.find(step => step.id === q.id)?.station })
        xp += q.xp
      }
      setGift(progress.level < 5 && result.level === 5 && result.awarded.length > 0)
      setWins(queue)
      enter(true)
      const changed = changes.find(step => step.id !== 'worlds') ?? changes[0]
      show(a.action === 'simulate' ? 'worlds' : a.action === 'scan'
        ? awarded[0]?.id ?? progress.offer?.id ?? selected ?? changed?.id
        : result.offer?.id ?? null)
      const worldCount = stepsFor(result, 'worlds').length
      const loyalty = a.action === 'scan' && worldCount > stepsFor(progress, 'worlds').length
        ? ` 3 Days, 3 Worlds · ${worldCount}/3 zile.` : ''
      if (result.message) setNotice({ text: result.message + loyalty, key: result.offer?.key })
    } catch (e) {
      setNotice({ bad: true, text: e instanceof Error ? e.message : 'Verifică internetul și încearcă din nou.' })
      refresh()
      top()
    } finally {
      sending.current = false
      setAction(undefined)
    }
  }

  const commands: Commands = {
    busy: !!action, run, prefs, show, person,
    onCode: raw => {
      const session = /^ROOM-([A-Z2-9]{6})$/i.exec(raw)
      setNotice(undefined)
      if (session) navigate('/room/' + session[1].toUpperCase())
      else setPending(raw)
      top()
    },
  }
  const offer = progress?.offer
  const q = questById(offer?.id ?? selected)
  const scan = code || pending
  const canScan = inside && !scan && !room && progress && !error && (!q || offer?.accepted || (!offer && q.id === 'worlds' && !done(progress, 'worlds')))

  return (
    <div className={s.page}>
      {waiting && <GroupSize en={en} cancel={() => setWaiting(undefined)} confirm={chosen => {
        setWaiting(undefined)
        setPrefs({ ...prefs, size: chosen })
        void run({ ...waiting, size: chosen })
      }} />}
      <header className={s.title}>
        {inside && q && !offer && !room && !scan && <button className={s.go} onClick={() => show(null)} disabled={commands.busy} aria-label="Înapoi la lista de misiuni"><ArrowLeft size={20} /></button>}
        <h1>Quests</h1>
        {canScan && <button className={s.go} aria-label="Mergi la scanare" onClick={() => document.getElementById('qr-scan')?.scrollIntoView({ block: 'center' })}><IcScan size={22} /></button>}
        {inside ? <span className={s.here}><i />{progress?.room ? `Sesiune ${progress.room}` : 'În NIBIRU'}</span>
          : <span className={s.away}><IcPin size={13} />În afara NIBIRU</span>}
      </header>
      {!inside ? <Away travelling={travelling} onTravel={() => travel(true)} />
        : error ? <div className={s.notice} role="alert">{error}<button className={s.retry} onClick={refresh}>Reîncearcă</button></div>
        : !progress ? <p className={s.notice} role="status">Se verifică pașaportul…</p>
        : <div className={s.hub}>
            <PassportBand progress={progress} />
            {notice && (!notice.key || notice.key === offer?.key) && <div role={notice.bad ? 'alert' : 'status'} className={s.message}>{notice.text}</div>}
            {room || scan ? <Confirm code={scan} room={room} {...commands} />
              : q ? <Mission key={q.id} q={q} progress={progress} spot={spot?.quest === q.id && !offer ? spot : undefined} {...commands} />
              : <>
                <Link to="/shop" className={s.shop}>
                  <Store size={26} />
                  <span><strong>Weekly Shop</strong><small>Ai {progress.coins} monede pentru premii</small></span>
                  <ArrowUpRight size={24} />
                </Link>
                <Discovery progress={progress} setPrefs={setPrefs} searching={action === 'offer'} {...commands} />
                <Catalog person={person} progress={progress} show={show} busy={commands.busy} />
                <div id="qr-scan" style={accent({ color: 'pink' })}><Scanner busy={commands.busy} onCode={commands.onCode} /></div>
                {!progress.completed && <Link className={s.routeLink} to="/misiune">
                  {en ? 'Promenade QR · +50 XP' : 'QR de pe Promenadă · +50 XP'} <IcArrowRight size={16} />
                </Link>}
                <Rewards progress={progress} />
                <div className={s.demoTools}>
                  <Link to="/operator">Operator</Link>
                  <Link to="/afise">Afișe QR</Link>
                  {progress.room
                    ? <button disabled={commands.busy} onClick={() => run({ action: 'leave' })}>Ieși din sesiune</button>
                    : <button disabled={commands.busy} onClick={() => { enter(false); show(null) }}>Ieși din NIBIRU</button>}
                </div>
              </>}
          </div>}
      {gift && !wins.length && <Milestone apply={apply} onClose={() => setGift(false)} />}
      {wins[0] && <Celebration key={wins[0].quest.id} win={wins[0]} hasNext={wins.length > 1 || gift} onNext={() => { setWins(w => w.slice(1)); top() }} />}
    </div>
  )
}

function GroupSize({ en, cancel, confirm }: { en: boolean; cancel: () => void; confirm: (n: number) => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} className={s.sizePrompt} aria-labelledby="group-size-title" onCancel={cancel}>
    <h2 id="group-size-title">{en ? 'How many people?' : 'Câte persoane sunteți?'}</h2>
    <p>{en ? 'Select your group size to check available places.' : 'Alege numărul de persoane ca să verificăm locurile disponibile.'}</p>
    <div>{[1, 2, 3, 4, 5, 6].map(n => <button key={n} onClick={() => confirm(n)}>{n}</button>)}</div>
    <button className={s.routeLink} onClick={cancel}>{en ? 'Cancel' : 'Renunță'}</button>
  </dialog>
}

function Confirm({ code, room, run, busy, show }: Commands & { code?: string; room?: string }) {
  const en = usePrefs().lang === 'en'
  const legacy = code?.toUpperCase() === 'LUNO27'
  const st = STATIONS.find(st => st.code && st.code === code?.toUpperCase())
  const welcome = code?.toLowerCase() === 'promenada-p7x3k9'
  const name = room ? 'Sesiune demo' : legacy ? (en ? 'The Luno quest has ended' : 'Misiunea Luno s-a încheiat') :
    welcome ? 'Primul QR de pe Promenadă' : st?.name ?? 'Confirmă acest cod'
  return <section className={s.notice} style={accent({ color: 'pink' })}>
    <strong>{name}</strong>
    {legacy ? <p className={s.qText}>{en ? 'Your rewards are safe. Explore the five new quests.' : 'Îți păstrezi recompensele. Descoperă cele cinci misiuni noi.'}</p>
      : <>
        <p className={s.qText}>{room ? 'Vei vedea pe radar disponibilitatea setată de organizator. La schimbarea sesiunii, rezervarea activă se eliberează.' : welcome ? '+50 XP · +10 monede' : st ? questById(st.quest)?.title : 'Cod pentru validare'}</p>
        <b className={s.mono}>{room || code}</b>
        <button className={s.primary} disabled={busy} onClick={() => run(room ? { action: 'join', room } : { action: 'scan', code: code! })}>
          {busy ? 'Se verifică…' : room ? 'Intră în sesiune' : 'Confirmă scanarea'}
        </button>
      </>}
    <button className={s.routeLink} disabled={busy} onClick={() => show(null)}><ArrowLeft size={17} /> Înapoi la Quests</button>
  </section>
}

function Away({ travelling, onTravel }: { travelling: boolean; onTravel: () => void }) {
  const en = usePrefs().lang === 'en'
  const steps = ['Pornim simularea…', 'Te mutăm pe Promenadă…', 'Ai ajuns în NIBIRU']
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (!travelling) return
    const t = [setTimeout(() => setStep(1), 800), setTimeout(() => setStep(2), 1800)]
    return () => t.forEach(clearTimeout)
  }, [travelling])

  return (
    <section className={`${s.away2} ${travelling ? s.travelling : ''}`}>
      <Radar mode={travelling ? 'travel' : 'away'} />

      {travelling ? (
        <div className={s.travelText} aria-live="polite">
          <strong key={step}>{steps[step]}</strong>
          <div className={s.travelBar}><i /></div>
        </div>
      ) : (
        <>
          <h2 className={s.big}>Descoperă NIBIRU în 5 misiuni.</h2>
          <p className={s.lead}>
            Intră pe Promenadă și găsește experiențe în zonele mai libere.
          </p>
          <ol className={s.how}>
            <li><b>01</b>{en ? 'Choose a quest or ask for a suggestion' : 'Alegi o misiune sau ceri o sugestie'}</li>
            <li><b>02</b>{en ? 'Follow the clues and scan the QR codes' : 'Urmezi indiciile și scanezi codurile QR'}</li>
            <li><b>03</b>{en ? 'Earn XP and spend coins in the shop' : 'Câștigi XP și folosești monedele în shop'}</li>
          </ol>
          <button className={s.travelBtn} onClick={onTravel}>
            Du-mă în NIBIRU
            <IcArrowRight size={20} strokeWidth={2.4} />
          </button>
          <p className={s.demoNote}>Demo · intrarea în festival și locația sunt simulate.</p>
        </>
      )}
    </section>
  )
}

const labels: Record<string, string> = {
  south: 'Sud', beach: 'Apus', neon: 'Neon', wheel: 'Roata', museum: 'Muzeu',
  court: 'Baschet', rink: 'Role', stage: 'Scenă',
}
function Radar({ mode, zones = [], target, size = 1 }: {
  mode: 'away' | 'travel' | 'idle' | 'search' | 'found'; zones?: Zone[]; target?: string; size?: number
}) {
  const off = mode === 'away' || mode === 'travel'
  const points = zones.length ? zones.map(z => ({
    ...z, free: z.free >= size || z.id === target, heat: band(z),
  })) : [
    'Sud', 'Parc', 'Muzeu', 'Scenă', 'Gaming', 'Plajă',
  ].map(id => ({ id, name: id, free: false, heat: 'closed' }))
  const places = points.map((z, i) => {
    const theta = 2 * Math.PI * i / points.length
    const radius = points.length > 9 ? i % 2 ? 68 : 120 : 109
    return { ...z, x: Math.round(150 + radius * Math.sin(theta)), y: Math.round(150 - radius * Math.cos(theta)) }
  })
  const dest = places.find(z => z.id === target)
  return (
    <div className={`${s.radar} ${s['r_' + mode]}`}>
      <svg viewBox="0 0 300 300" aria-hidden="true">
        <defs>
          <linearGradient id="sweep" x1="0" x2="1">
            <stop offset="0" stopColor="var(--pink)" stopOpacity="0" />
            <stop offset="1" stopColor="var(--pink)" stopOpacity=".35" />
          </linearGradient>
        </defs>
        {[132, 96, 60].map(r => <circle key={r} cx="150" cy="150" r={r} className={s.ring} />)}
        <path d="M150 18v264M18 150h264" className={s.axis} />
        <g className={s.sweep}><path d="M150 150 L150 18 A132 132 0 0 1 243 57 Z" fill="url(#sweep)" /></g>
        {dest && <path d={`M150 150 Q ${dest.x} 150 ${dest.x} ${dest.y}`} className={s.route} />}
        {places.map(z => (
          <g key={z.id} className={`${s.zone} ${off ? '' : s[z.heat]} ${target === z.id ? s.target : ''}`} transform={`translate(${z.x} ${z.y})`}>
            <circle r="13" className={s.halo} />
            <circle r="5.5" />
            {!off && !z.free && <path d="M-6 6 6-6" stroke="var(--text)" strokeWidth="1.8" />}
            <text y={z.y > 150 ? 21 : -13}>{labels[z.id] ?? z.name.split(' ')[0].slice(0, 10)}</text>
          </g>
        ))}
        <g className={s.you}>
          <circle r="16" className={s.youPulse} />
          <circle r="9" />
          <text y="-16">TU</text>
        </g>
        {mode === 'away' && <path d="M48 282 Q 70 200 150 150" className={s.route} />}
      </svg>
    </div>
  )
}

function Discovery({ progress, person, prefs, run, busy, searching, setPrefs }: Commands & {
  progress: Progress; searching: boolean; setPrefs: (p: Preferences) => void
}) {
  const en = usePrefs().lang === 'en'
  if (QUESTS.every(q => done(progress, q.id))) return (
    <section className={s.allDone}>
      <strong>{en ? 'You’ve completed all five quests!' : 'Ai terminat toate cele 5 misiuni!'}</strong>
      {!progress.completed && <span>{en ? 'You can still scan the QR code on the Promenade.' : 'Mai poți scana codul QR de pe Promenadă.'}</span>}
      <Link to="/pasaport" state={{ fromQuests: true }} className={s.retry}>{en ? 'View passport' : 'Vezi pașaportul'}</Link>
    </section>
  )
  return (
    <section className={s.console}>
      <div className={s.consoleHead}>
        <span>{person ? 'Radar · ' + person.name : 'Radar NIBIRU'}</span>
        <span className={s.unavailable}>⊘ indisponibil pentru tine</span>
      </div>
      <span className={s.legend}>
        <i className={s.low}/>liber <i className={s.medium}/>moderat <i className={s.high}/>aglomerat <i className={s.critical}/>critic
      </span>
      <Radar mode={searching ? 'search' : 'idle'} zones={progress.zones} size={prefs.size || undefined} />
      <button className={`${s.ask} ${searching ? s.asking : ''}`} onClick={() => run({ action: 'offer', ...prefs })} disabled={busy}>
        <span className={s.askLabel}>{searching ? 'Caut un loc…' : 'Cere quest'}</span>
        <span className={s.askIcon}><IcArrowRight size={22} strokeWidth={2.6} /></span>
        <i className={s.askProgress} />
      </button>
      <details className={s.details}>
        <summary>Preferințe{!prefs.size ? '' : ' · '}{!prefs.size ? '' : prefs.size === 1 ? 'Individual' : `Grup de ${prefs.size}`}{prefs.freeOnly && ' · Gratuit'}</summary>
        <div className={s.filters}>
          <label>Ce preferi?
            <select value={prefs.interest} onChange={e => setPrefs({ ...prefs, interest: e.target.value })}>
              {person && <option value="profile">{identity ? `Pentru ${person.name}` : `Vizita mea · ${person.name}`}</option>}
              <option value="">Orice activitate</option>
              {QUESTS.filter(q => q.id !== 'worlds').map(q => <option key={q.id} value={q.id}>{q.tag}</option>)}
              <option value="family">În familie</option>
            </select>
          </label>
          <label>Persoane
            <select value={prefs.size} onChange={e => setPrefs({ ...prefs, size: Number(e.target.value) })}>
              {!prefs.size && <option value={0} disabled>{en ? 'Not confirmed' : 'Neconfirmat'}</option>}
              {[1,2,3,4,5,6].map(n => <option key={n}>{n}</option>)}
            </select>
          </label>
          <label><input type="checkbox" checked={prefs.freeOnly} onChange={e => setPrefs({ ...prefs, freeOnly: e.target.checked })} /> Doar experiențe gratuite</label>
        </div>
        {prefs.size > 1 && <p>Rezervăm loc pentru tot grupul. Recompensa intră o singură dată în acest pașaport.</p>}
      </details>
      <p className={s.demoNote}>Demo · distanțele și aglomerația sunt simulate.</p>
    </section>
  )
}

function Catalog({ progress, person, show, busy }: Pick<Commands,'show' | 'busy' | 'person'> & { progress: Progress }) {
  const preferred = person?.quests ?? []
  const rank = (q: Quest) => (done(progress,q.id) ? 10 : 0) + (preferred.includes(q.id) ? preferred.indexOf(q.id) : 3)
  const ordered = person ? [...QUESTS].sort((a,b) => rank(a) - rank(b)) : QUESTS
  return (
    <section className={s.section}>
      <div className={s.secHead}>
        <h3>{person ? 'Pentru tine' : 'Misiunile tale'}</h3>
        <span className={s.mono}>{QUESTS.filter(q => done(progress, q.id)).length}/{QUESTS.length}</span>
        <Link className={s.mapLink} to="/map"><MapIcon size={16} />Hartă</Link>
      </div>
      <div className={s.series}>{ordered.map(q => {
        const earned = done(progress, q.id)
        return <button key={q.id} data-series={q.id} onClick={() => show(q.id)} className={s.tile} style={accent(q)} disabled={busy}>
          <span className={s.tilePic}><QuestArt level={q.level} /></span>
          <span className={s.tileBody}>
            <strong>{q.title}</strong>
            <small>{q.id === 'worlds' && !earned ? 'Activă în fundal' : preferred.includes(q.id) && !earned ? 'Recomandat' : q.tag} · +{q.xp} XP</small>
          </span>
          <span className={s.tileCount}>
            {earned ? <IcCheck size={18} className={s.finished} aria-label="Finalizat" /> : `${stepsFor(progress, q.id).length}/${q.total}`}
            <ChevronRight size={17} />
          </span>
        </button>
      })}</div>
      <p className={s.mini}>Poți încerca orice misiune, indiferent de nivel. Ai deja un cod? Scanează-l aici.</p>
    </section>
  )
}

function availability(st: Station, progress: Progress, prefs: Preferences) {
  const zone = progress.zones.find(z => z.id === st.zone)
  const status = prefs.freeOnly && st.cost !== 'Gratuit' ? 'Cu plată' :
    zone?.open === false ? 'Închis' : !zone || zone.free < (prefs.size || 1) ? 'Indisponibil' : ''
  return { zone, status }
}

function Mission({ progress, q, spot, ...commands }: Commands & { progress: Progress; q: Quest; spot?: Station }) {
  const { busy, run, show, onCode, prefs } = commands
  const fromNow = useLocation().state?.fromNow === true
  const en = usePrefs().lang === 'en'
  const p = progress
  const list = stepsFor(p, q.id)
  const n = list.length
  const earned = done(p, q.id)
  const offer = p.offer
  const target = stationById(offer?.station)
  const needsChoice = q.id === 'beat' || q.id === 'taste'
  const worlds = q.id === 'worlds'
  const visited = spot && list.some(step => step.step === spot.step)
  const preferred = spot && !visited ? spot : undefined
  const status = preferred && availability(preferred, p, prefs).status
  return <>
    <article className={s.quest} style={accent(q)}>
      <div className={s.qHead}>
        <div>
          <span className={s.kind}>{q.tag} · Niv. {q.level}</span>
          <h2>{q.title}</h2>
          <span className={s.gain}>+{q.xp} XP · +{coinsFor(q.xp)} monede</span>
        </div>
        <div className={s.headArt}><QuestArt level={q.level} /></div>
      </div>
      <div className={s.qBody}>
        <div className={s.meter} role="progressbar" aria-valuenow={n} aria-valuemax={q.total} aria-label={`${n} din ${q.total} obiective`}>
          {Array.from({ length: q.total }, (_, i) => <span key={i} className={i < n ? s.lit : ''} />)}
          <b>{n}/{q.total}</b>
        </div>
        {offer && target
          ? <Target key={target.id} progress={p} station={target} {...commands} />
          : <>
            <p className={s.qText}>{earned ? (en ? 'Quest completed. You received your reward.' : 'Ai terminat misiunea și ai primit recompensa.') : q.text}</p>
            {earned ? <Link to={q.id === 'taste' ? '/shop?item=bunzo' : worlds ? '/shop' : '/pasaport'} state={{ fromQuests: true }} className={s.primary}>
              {worlds ? 'Vezi Golden Ticket' : q.id === 'taste' ? 'Vezi oferta BUNZO' : 'Vezi pașaportul'}
            </Link> : <>
              <div className={s.facts}><Clock3 size={15} />{q.duration}<Ticket size={15} />{q.cost}</div>
              {prefs.freeOnly && <p className={s.mini}>Ai selectat doar experiențe gratuite. Modifică preferințele din radar pentru a vedea toate ofertele.</p>}
            </>}
            {worlds ? <Worlds progress={p} {...commands} /> : null}
            {!earned && visited && <p className={s.mini}>Ai bifat deja etapa aleasă pe hartă.</p>}
            {!earned && preferred && !needsChoice && (
              <button className={`${s.primary} ${s.mapOffer}`} data-station={preferred.id} disabled={busy || !!status}
                onClick={() => run({ action: 'offer', ...prefs, id: q.id, station: preferred.id })}>
                <MapPin size={17} />{status ? `Punct pe hartă · ${status}` : fromNow ? 'Cere quest · ' + preferred.name : 'Cere punctul ales pe hartă'}
              </button>
            )}
            {!earned && (needsChoice
              ? <Picker q={q} progress={p} spot={preferred} {...commands} />
              : <button className={preferred ? s.routeLink : s.primary} disabled={busy} onClick={() => run({ action: 'offer', ...prefs, id: q.id })}>
                  {busy ? 'Caut un loc…' : preferred ? 'Lasă radarul să aleagă' : n ? 'Continuă misiunea' : 'Cere quest'}
                </button>)}
            {!earned && worlds && <div id="qr-scan"><Scanner onCode={onCode} busy={busy} /></div>}
            {!!n && !worlds && <div className={s.list}>
              {list.map(step => <div key={step.step} className={`${s.step} ${s.checked}`}>
                <b><IcCheck size={15} /></b><span>{stationById(step.station)?.name ?? step.step}</span>
              </div>)}
            </div>}
          </>}
      </div>
    </article>
    {q.id === 'summer' && n > 0 && <div style={accent(q)}><Collage count={n} scope={list.map(t => t.earnedAt).sort()[0]} /></div>}
    {!offer && <button className={s.routeLink} disabled={busy} onClick={() => show(null)}><ArrowLeft size={17} /> Toate misiunile</button>}
  </>
}

function Target({ station: st, progress, busy, run, onCode }: Commands & { station: Station; progress: Progress }) {
  const offer = progress.offer!
  const zone = progress.zones.find(z => z.id === st.zone)
  const riddle = !!st.code
  const until = new Date(offer.expires).toLocaleTimeString('ro-RO', { timeZone: 'Europe/Bucharest', hour: '2-digit', minute: '2-digit' })
  return <>
    <p className={s.eyebrow}>{offer.accepted ? 'În desfășurare' : 'Propunere pentru tine'} · {riddle ? 'Ghicitoare' : st.name}</p>
    <p className={s.qText}>{st.clue}</p>
    {!offer.accepted && offer.id !== 'beat' && <p className={s.mini}>
      {offer.id === 'taste' ? 'Primești recompensa după trei achiziții diferite. Ai nevoie de street food, o băutură fără alcool și un desert.'
        : offer.id === 'worlds' ? 'Primești recompensa după trei experiențe în zile diferite. Ai nevoie de mâncare, aventură și un spectacol.'
        : 'Primești recompensa după ce găsești toate cele trei puncte.'}
    </p>}
    {offer.accepted && riddle && <details className={s.details}>
      <summary>Am nevoie de un indiciu</summary>
      <p>{st.hint}</p>
    </details>}
    {!riddle && <p className={s.mini}>{st.hint} Codul se poate folosi o singură dată, în 10 minute.</p>}
    <ul className={s.meta}>
      {!riddle && <li><MapPin size={16} />{zone?.name}</li>}
      <li><Footprints size={16} />~{70 * st.walk} m · {st.walk} min · {st.cost}</li>
      <li><Users size={16} />{zone && loadPercent(zone)}% ocupat <span>· {offer.size === 1 ? '1 loc' : `${offer.size} locuri`} până la {until}</span></li>
    </ul>
    {!offer.accepted ? <div className={s.actions}>
      <button className={s.accept} disabled={busy} onClick={() => run({ action: 'accept', offerId: offer.key })}>Accept</button>
      <button className={s.refuse} disabled={busy} onClick={() => run({ action: 'release', offerId: offer.key })}>Nu acum</button>
    </div> : <>
      <Link to={`/map?pin=${st.zone}&from=promenada`} className={s.primary}>
        <MapIcon size={18} />Deschide harta<ArrowUpRight size={17} />
      </Link>
      <details className={s.details}>
        <summary>Arată traseul</summary>
        <Radar mode="found" zones={progress.zones} target={st.zone} size={offer.size} />
        <p>Promenadă → {zone?.name} · {st.walk} min pe jos</p>
        <p>Hartă orientativă pentru demo</p>
      </details>
      {riddle && <p className={s.mini}>Găsește afișul la destinație și scanează codul QR.</p>}
      <div id="qr-scan"><Scanner busy={busy} onCode={onCode} /></div>
      <button className={s.giveUp} onClick={() => run({ action: 'release', offerId: offer.key })} disabled={busy}>Pune pe pauză</button>
    </>}
    <p className={s.mini}>Locurile se eliberează când renunți sau expiră timpul. Păstrezi etapele validate.</p>
  </>
}

function Picker({ q, progress, prefs, run, busy, spot }: Commands & { progress: Progress; q: Quest; spot?: Station }) {
  const fromNow = useLocation().state?.fromNow === true
  const groups = q.id === 'taste' ? [['street', 'Street Food'], ['drink', 'Băuturi fără alcool'], ['sweet', 'Desert']] : [['play', 'Alege o provocare']]
  if (spot) groups.sort(([a], [b]) => Number(b === spot.step) - Number(a === spot.step))
  const list = stepsFor(progress, q.id)
  return <>
    <button className={s.primary} disabled={busy} onClick={() => run({ action: 'offer', ...prefs, id: q.id })}>
      {busy ? 'Caut un loc…' : 'Lasă radarul să aleagă'}
    </button>
    {groups.filter(([key]) => !list.some(t => t.step === key)).map(([key, title]) =>
      <div key={key} className={s.list}>
        <p className={s.eyebrow}>{title}</p>
        {STATIONS.filter(st => st.quest === q.id && st.step === key)
          .sort((a,b) => Number(b === spot) - Number(a === spot)).map(st => {
          const { zone, status } = availability(st, progress, prefs)
          return (
            <button key={st.id} data-station={st.id} className={`${s.step} ${spot === st ? s.picked : ''}`} disabled={busy || !!status}
              onClick={() => run({ action: 'offer', ...prefs, id: q.id, station: st.id })}>
              <span>
                {spot === st && <span className={s.pickedBadge}><MapPin size={13} />{fromNow ? 'Recomandat pentru tine' : 'Ales pe hartă'}</span>}
                {st.name}<small>{st.walk} min · {st.cost} · {status || `${zone && loadPercent(zone)}% ocupat`}</small>
              </span>
              {!status && <ChevronRight size={17} />}
            </button>
          )
        })}
      </div>
    )}
  </>
}

function Worlds({ progress, run, busy }: Commands & { progress: Progress }) {
  const list = stepsFor(progress, 'worlds')
  return <>
    <div className={s.list}>
      {[
        ['food', 'Food World', 'Codul de pe un bon eligibil'],
        ['play', 'Adventure World', 'O provocare sau Muzeul Planetelor'],
        ['show', 'Entertainment World', 'Participare la un spectacol'],
      ].map(([key, name, how], i) => {
        const step = list.find(t => t.step === key)
        return <div key={key} className={`${s.step} ${step ? s.checked : ''}`}>
          <b>{step ? <IcCheck size={15} /> : i + 1}</b>
          <span>{name}<small>{step ? step.day.split('-').reverse().join('.') : how}</small></span>
        </div>
      })}
    </div>
    <p className={s.mini}>Se păstrează o singură experiență pe zi. Folosim ora României.</p>
    {progress.simulated && <p className={s.mini}>Pașaport demo · primele două zile sunt simulate.</p>}
    {!list.length && <details className={s.details}>
      <summary>Mod demo pentru prezentare</summary>
      <p>Adaugă două zile de test în acest pașaport. Continuă apoi cu un cod de spectacol.</p>
      <button className={s.routeLink} disabled={busy} onClick={() => run({ action: 'simulate' })}>Simulează primele 2 zile</button>
    </details>}
  </>
}
