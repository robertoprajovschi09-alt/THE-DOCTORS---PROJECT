import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { IcArrowRight, IcCheck, IcClose, IcExternal, IcList, IcLock, IcPin, IcQuestion, IcScan } from '../ui/icons'
import { claimQuest, InvalidAnswer, usePassport, type Progress } from '../passport/progress'
import { coinsFor, QUEST_XP } from '../passport/rules'
import {
  QUESTS, byId, loadView, nextQuest, stampDate, startView, victory, viewKey,
  type Quest, type View, type Win,
} from './quests'
import { Celebration } from './Celebration'
import { PassportBand, Rewards } from './Rewards'
import s from './Adventures.module.css'

const accent = (q: { color: string }) => ({ '--c': `var(--${q.color})` }) as CSSProperties
const KIND_ICON = { qr: IcScan, text: IcQuestion, gps: IcPin, cod: IcLock, alegere: IcList }

export default function Adventures() {
  const { code } = useParams()
  const navigate = useNavigate()
  const { progress, error, refresh, apply } = usePassport()
  const [view, setView] = useState(loadView)
  const [travelling, setTravelling] = useState(false)
  const [win, setWin] = useState<Win | null>(null)
  const [message, setMessage] = useState('')
  const inside = !!code || view.inNibiru
  const update = (patch: Partial<View>) => setView(previous => ({ ...previous, ...patch }))

  useEffect(() => {
    try { localStorage.setItem(viewKey, JSON.stringify(view)) } catch { /* optional */ }
  }, [view])

  useEffect(() => {
    if (!travelling) return
    const timer = window.setTimeout(() => {
      setTravelling(false)
      setView(previous => ({ ...previous, inNibiru: true }))
      window.scrollTo(0, 0)
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : 2600)
    return () => window.clearTimeout(timer)
  }, [travelling])

  function finish(q: Quest, result: Progress & { awarded: boolean }) {
    apply(result)
    update({
      inNibiru: true,
      active: view.active === q.id ? null : view.active,
      offer: view.offer === q.id ? null : view.offer,
      skipped: view.skipped.filter(id => id !== q.id),
    })
    const stamp = result.stamps.find(item => item.id === q.id)
    if (result.awarded && stamp) {
      setMessage('')
      setWin(victory(q, result.xp, stamp.earnedAt))
    } else {
      setMessage('Ai deja această ștampilă. Soldul a fost actualizat.')
    }
  }

  return (
    <div className={s.page}>
      <header className={s.title}>
        <h1>Adventures</h1>
        {inside ? (
          <span className={s.here}><i />{code ? 'Luno Bistro' : 'În NIBIRU'}</span>
        ) : (
          <span className={s.away}><IcPin size={13} />În afara NIBIRU</span>
        )}
      </header>
      {!inside ? <Away travelling={travelling} onTravel={() => setTravelling(true)} />
        : error ? <div className={s.notice} role="alert">{error}<button className={s.retry} onClick={refresh}>Reîncearcă</button></div>
        : !progress ? <p className={s.notice} role="status">Se verifică pașaportul…</p>
        : <Hub code={code} progress={progress} view={view} update={update} finish={finish} message={message} />}
      {win && (
        <Celebration
          win={win}
          onNext={() => {
            setWin(null)
            if (code) navigate('/adventures', { replace: true })
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        />
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 1. În afara festivalului                                            */
/* ------------------------------------------------------------------ */

function Away({ travelling, onTravel }: { travelling: boolean; onTravel: () => void }) {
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
          <h2 className={s.big}>Misiunile apar când ajungi în NIBIRU.</h2>
          <p className={s.lead}>
            Explorează festivalul și rezolvă misiuni în zonele mai libere. Primești XP, monede și ștampile în pașaport.
          </p>
          <ol className={s.how}>
            <li><b>01</b>Ceri un quest când ești în festival</li>
            <li><b>02</b>Mergi acolo și îl rezolvi</li>
            <li><b>03</b>Iei ștampila, XP-ul și recompensa</li>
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

/* Harta stilizată a festivalului: inele + zone. Verde = liber, roz = aglomerat. */
const ZONES = [
  { id: 'Promenada Sud', x: 92, y: 206, free: true },
  { id: 'Parc', x: 214, y: 92, free: true },
  { id: 'Hype Play', x: 222, y: 196, free: true },
  { id: 'Berăria', x: 84, y: 104, free: false },
  { id: 'Arena', x: 150, y: 58, free: false },
  { id: 'Promenada', x: 196, y: 140, free: false },
]

function Radar({ mode, target }: { mode: 'away' | 'travel' | 'idle' | 'search' | 'found'; target?: string }) {
  const off = mode === 'away' || mode === 'travel'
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
        {ZONES.map(z => (
          <g key={z.id} className={`${s.zone} ${off ? '' : z.free ? s.free : s.busy} ${target === z.id ? s.target : ''}`} transform={`translate(${z.x} ${z.y})`}>
            <circle r="13" className={s.halo} />
            <circle r="5.5" />
            <text y="24">{z.id}</text>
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

/* ------------------------------------------------------------------ */
/* 2. Hub-ul Adventures                                                */
/* ------------------------------------------------------------------ */

type Finish = (quest: Quest, result: Progress & { awarded: boolean }) => void
function Hub({ code, progress, view, update, finish, message }: {
  code?: string
  progress: Progress
  view: View
  update: (patch: Partial<View>) => void
  finish: Finish
  message: string
}) {
  const done = progress.stamps.map(item => item.id)
  const available = (id: string | null) => QUESTS.find(q => q.id === id && !done.includes(q.id))
  const offer = available(view.offer)
  const active = available(view.active)
  const [searching, setSearching] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const next = nextQuest({ done, skipped: view.skipped })

  function ask() {
    if (!next) return
    setSearching(true)
    timer.current = window.setTimeout(() => {
      setSearching(false)
      update({ offer: next.id })
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 200 : 1700)
  }
  const refuse = (q: Quest) => {
    const skipped = [...view.skipped.filter(id => id !== q.id), q.id]
    const other = nextQuest({ done, skipped })
    update({ skipped, offer: other && other.id !== q.id ? other.id : null })
  }

  if (code) {
    return (
      <div className={s.hub}>
        <PassportBand progress={progress} />
        {done.includes('luno') ? (
          <section className={s.notice}>
            <strong>Ai deja această ștampilă.</strong>
            <span>Vizita la Luno Bistro este în pașaport. Recompensa se acordă o singură dată.</span>
            <Link to="/pasaport" state={{ fromQuests: true }} className={s.retry}>Vezi pașaportul</Link>
          </section>
        ) : <ActiveQuest q={byId('luno')!} code={code} finish={finish} />}
        <Link className={s.routeLink} to="/adventures" replace>Înapoi la Adventures</Link>
      </div>
    )
  }

  return (
    <div className={s.hub}>
      <PassportBand progress={progress} />
      {message && <p className={s.demoNote} role="status">{message}</p>}
      {active ? (
        <ActiveQuest key={active.id} q={active} finish={finish} giveUp={() => update({ active: null })} />
      ) : offer && !searching ? (
        <Offer q={offer} onAccept={() => update({ active: offer.id, offer: null })} onRefuse={() => refuse(offer)} />
      ) : !next ? (
        <section className={s.allDone}>
          <strong>Ai terminat toate cele 5 quest-uri!</strong>
          <span>{progress.completed ? 'Ai și ștampila bonus de pe Promenadă.' : 'Mai poți lua ștampila bonus de pe Promenadă.'}</span>
          <Link className={s.retry} state={{ fromQuests: true }} to="/pasaport">Vezi pașaportul</Link>
        </section>
      ) : (
        <section className={s.console}>
          <div className={s.consoleHead}>
            <span>Radar NIBIRU</span>
            <span className={s.legend}><i className={s.lgFree} />liber <i className={s.lgBusy} />aglomerat</span>
          </div>
          <Radar mode={searching ? 'search' : 'idle'} />
          <button className={`${s.ask} ${searching ? s.asking : ''}`} onClick={ask} disabled={searching}>
            <span className={s.askLabel}>{searching ? 'Caut o zonă liberă…' : 'Cere quest'}</span>
            <span className={s.askIcon}><IcArrowRight size={22} strokeWidth={2.6} /></span>
            <i className={s.askProgress} />
          </button>
          <p className={s.askNote}>Demo · aglomerația din zone este simulată.</p>
        </section>
      )}
      <Stamps progress={progress} />
      <Rewards level={progress.level} />
      <div className={s.demoTools}>
        <button onClick={() => update(startView)}>Ieși din NIBIRU (demo)</button>
      </div>
    </div>
  )
}

function QuestHead({ q }: { q: Quest }) {
  const Icon = KIND_ICON[q.kind]
  return (
    <div className={s.qHead}>
      <span className={s.kind}><Icon size={15} />{q.tag}</span>
      <span className={s.gain}>+{q.xp} XP · +{coinsFor(q.xp)} monede</span>
    </div>
  )
}

function Offer({ q, onAccept, onRefuse }: { q: Quest; onAccept: () => void; onRefuse: () => void }) {
  return (
    <article className={`${s.quest} ${s.dealt}`} style={accent(q)} key={q.id}>
      <QuestHead q={q} />
      <div className={s.qBody}>
        <p className={s.eyebrow}>Quest nou pentru tine</p>
        <h2>{q.title}</h2>
        <p className={s.qText}>{q.text}</p>
        <ul className={s.meta}>
          <li><IcPin size={16} />{q.place}<span>· {q.zone}</span></li>
          <li><i className={s.freeDot} />{q.why}</li>
        </ul>
        {q.sponsor && (
          <div className={s.sponsor}>
            <span className={s.sTag}>Sponsorizat</span>
            <strong>{q.sponsor.name}</strong>
            <span>{q.sponsor.offer}</span>
          </div>
        )}
        <div className={s.actions}>
          <button className={s.accept} onClick={onAccept}>Accept</button>
          <button className={s.refuse} onClick={onRefuse}>Refuz</button>
        </div>
        {q.kind !== 'alegere' && <Route q={q} />}
      </div>
    </article>
  )
}

const Route = ({ q }: { q: Quest }) => (
  <a className={s.routeLink} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q.place + ' NIBIRU')}`} target="_blank" rel="noreferrer">
    Arată drumul <IcExternal size={15} />
  </a>
)

/* ------------------------------------------------------------------ */
/* 3. Questul acceptat: cele 5 validări                                */
/* ------------------------------------------------------------------ */

type Submit = (answer: string) => Promise<void>

function ActiveQuest({ q, code, finish, giveUp }: { q: Quest; code?: string; finish: Finish; giveUp?: () => void }) {
  const [busy, setBusy] = useState(false)
  const [issue, setIssue] = useState('')
  const [wrong, setWrong] = useState<string[]>([])
  const sending = useRef(false)
  const current = useRef(true)
  useEffect(() => {
    current.current = true
    return () => { current.current = false }
  }, [])

  const submit: Submit = async answer => {
    if (sending.current || !answer.trim()) return
    sending.current = true
    setBusy(true)
    setIssue('')
    try {
      const result = await claimQuest(q.id, answer)
      if (current.current) finish(q, result)
    } catch (err) {
      if (!current.current) return
      if (err instanceof InvalidAnswer) {
        setWrong(previous => [...previous.slice(-3), answer])
        setIssue(code ? 'Cod Luno nerecunoscut. Scanează din nou afișul.' : 'Răspuns incorect. Încearcă din nou.')
        navigator.vibrate?.([20, 40, 20])
      } else {
        setIssue(err instanceof Error ? err.message : 'Conexiunea s-a întrerupt. Încearcă din nou.')
      }
    } finally {
      sending.current = false
      if (current.current) setBusy(false)
    }
  }

  return (
    <article className={`${s.quest} ${s.dealt}`} style={accent(q)}>
      <QuestHead q={q} />
      <div className={s.qBody}>
        <p className={s.eyebrow}>{code ? 'Cod QR · ' : 'În desfășurare · '}{q.place}</p>
        <h2>{q.title}</h2>
        <p className={s.qText}>{code ? 'Confirmă vizita la Luno Bistro pentru a primi ștampila în pașaport.' : q.text}</p>
        <fieldset className={s.validation} disabled={busy} aria-busy={busy}>
          {code ? <button className={s.primary} onClick={() => submit(code)}>Confirmă vizita</button>
            : q.kind === 'qr' ? <QrCheck submit={submit} />
            : q.kind === 'text' ? <TextCheck submit={submit} hint={wrong.length > 0 ? 'Are cabine colorate și se vede de pe plajă.' : undefined} />
            : q.kind === 'cod' ? <TextCheck submit={submit} code hint="În demo, parola de pe cartonașul barmanului este ORBITA." />
            : q.kind === 'gps' ? <GpsCheck submit={submit} />
            : <ChoiceCheck q={q} wrong={wrong} submit={submit} />}
        </fieldset>
        {busy && <p className={s.hint} role="status">Se verifică misiunea…</p>}
        {issue && <p className={s.wrong} role="alert">{issue}</p>}
        {giveUp && <div className={s.activeFoot}>
          {q.kind !== 'alegere' && <Route q={q} />}
          <button className={s.giveUp} onClick={giveUp} disabled={busy}>Renunț</button>
        </div>}
      </div>
    </article>
  )
}

function QrCheck({ submit }: { submit: Submit }) {
  const [scanning, setScanning] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return (
    <div className={s.check}>
      <div className={`${s.viewfinder} ${scanning ? s.scanning : ''}`}>
        <i className={s.corners} />
        <i className={s.scanline} />
        <span>Deschide camera telefonului și scanează afișul Luno sau introdu codul de sub QR.</span>
      </div>
      <button className={s.primary} disabled={scanning} onClick={() => {
        setScanning(true)
        timer.current = window.setTimeout(() => {
          setScanning(false)
          void submit('LUNO27')
        }, 1400)
      }}>
        <IcScan size={20} />{scanning ? 'Se scanează…' : 'Scanează codul (demo)'}
      </button>
      <TextCheck submit={submit} code compact disabled={scanning} hint="Cod de test · LUNO27" />
    </div>
  )
}

function TextCheck({ submit, code, compact, hint, disabled }: {
  submit: Submit; code?: boolean; compact?: boolean; hint?: string; disabled?: boolean
}) {
  const [value, setValue] = useState('')
  const check = (event: FormEvent) => {
    event.preventDefault()
    if (!disabled) void submit(value)
  }
  return (
    <form className={`${s.answer} ${compact ? s.compact : ''}`} onSubmit={check}>
      <label>
        <span>{compact ? 'Codul de sub QR' : code ? 'Parola zilei' : 'Răspunsul tău'}</span>
        <div className={s.field}>
          <input value={value} onChange={e => setValue(code ? e.target.value.toUpperCase() : e.target.value)}
            placeholder={code ? 'ex. ABC123' : 'Scrie aici'} autoCapitalize={code ? 'characters' : 'off'}
            autoComplete="off" spellCheck={false} className={code ? s.mono : ''} disabled={disabled} maxLength={128} />
          <button type="submit" aria-label="Verifică" disabled={disabled || !value.trim()}><IcArrowRight size={20} strokeWidth={2.4} /></button>
        </div>
      </label>
      {hint && <p className={s.hint}>{hint}</p>}
    </form>
  )
}

function GpsCheck({ submit }: { submit: Submit }) {
  const START = 320
  const [dist, setDist] = useState(START)
  const [walking, setWalking] = useState(false)
  const ok = dist === 0
  const raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  function walk() {
    setWalking(true)
    const t0 = performance.now()
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 3200)
      setDist(Math.round(START * (1 - k * (2 - k))))
      if (k < 1) raf.current = requestAnimationFrame(tick)
      else void submit('demo-hype').finally(() => {
        setWalking(false)
        setDist(START)
      })
    }
    raf.current = requestAnimationFrame(tick)
  }
  const progress = 1 - dist / START
  return (
    <div className={s.check}>
      <div className={s.gps}>
        <div className={s.gpsTrack}>
          <i className={s.gpsFill} style={{ width: `${progress * 100}%` }} />
          <span className={s.gpsYou} style={{ left: `${progress * 100}%` }} />
          <span className={`${s.gpsZone} ${ok ? s.gpsIn : ''}`}>{ok ? <IcCheck size={16} /> : null}</span>
        </div>
        <div className={s.gpsNums}>
          <strong className={s.mono}>{dist} m</strong>
          <span>{ok ? 'Ai intrat în zonă' : walking ? 'Te apropii de Hype Play…' : 'până la Hype Play'}</span>
        </div>
      </div>
      <button className={s.primary} onClick={walk} disabled={walking}>
        <IcPin size={20} />{walking ? 'Mergi spre zonă…' : 'Pornește spre zonă (demo)'}
      </button>
    </div>
  )
}

function ChoiceCheck({ q, wrong, submit }: { q: Quest; wrong: string[]; submit: Submit }) {
  return (
    <div className={s.choices}>
      {q.options!.map((option, i) => {
        const bad = wrong.includes(String(i))
        return (
          <button key={option} className={`${s.choice} ${bad ? s.choiceBad : ''}`} disabled={bad} onClick={() => submit(String(i))}>
            <b>{String.fromCharCode(65 + i)}</b>{option}
            {bad && <IcClose size={18} />}
          </button>
        )
      })}
    </div>
  )
}

function Stamps({ progress }: { progress: Progress }) {
  const stamps = [{ id: 'promenada' as const, stamp: 'Promenada', color: 'pink' }, ...QUESTS]
  return (
    <section className={s.section}>
      <div className={s.secHead}>
        <h3>Ștampilele tale</h3>
        <span className={s.mono}>{progress.stamps.length}/{stamps.length}</span>
      </div>
      <Link to="/pasaport" state={{ fromQuests: true }} className={s.stamps} aria-label="Deschide colecția în pașaport">
        {stamps.map((q, i) => {
          const got = progress.stamps.find(item => item.id === q.id)
          return (
            <div key={q.id} data-quest={q.id} className={`${s.stamp} ${got ? s.got : ''}`} style={{ ...accent(q), '--r': `${[-7, 6, -3, 9, -6, 4][i]}deg` } as CSSProperties}>
              <small>{got ? 'NIBIRU' : 'DE OBȚINUT'}</small>
              <strong>{q.stamp}</strong>
              <small>{got ? stampDate(got.earnedAt) : `+${QUEST_XP[q.id]} XP`}</small>
            </div>
          )
        })}
      </Link>
      {!progress.completed && <Link className={s.routeLink} to="/misiune">Ștampila bonus de pe Promenadă <IcArrowRight size={16} /></Link>}
    </section>
  )
}
