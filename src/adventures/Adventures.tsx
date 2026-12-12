import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { IcArrowRight, IcCheck, IcClose, IcExternal, IcList, IcLock, IcPin, IcQuestion, IcScan } from '../ui/icons'
import {
  QUESTS, REWARD_EVERY, XP_PER_LEVEL, byId, complete, isRight, levelOf, nextQuest, resetProgress, setProgress, useProgress,
  type Quest, type Win,
} from './quests'
import { Celebration } from './Celebration'
import { Milestone } from './Milestone'
import { ShopButton } from './Shop'
import s from './Adventures.module.css'

const accent = (q: Quest) => ({ '--c': `var(--${q.color})` }) as CSSProperties
const KIND_ICON = { qr: IcScan, text: IcQuestion, gps: IcPin, cod: IcLock, alegere: IcList }

export default function Adventures() {
  const p = useProgress()
  const [travelling, setTravelling] = useState(false)
  const [win, setWin] = useState<Win | null>(null)

  function travel() {
    setTravelling(true)
    setTimeout(() => {
      setTravelling(false)
      setProgress({ inNibiru: true })
      window.scrollTo(0, 0)
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : 2600)
  }

  return (
    <div className={s.page}>
      <header className={s.title}>
        <h1>Adventures</h1>
        {p.inNibiru ? (
          <span className={s.here}><i />În NIBIRU</span>
        ) : (
          <span className={s.away}><IcPin size={13} />În afara NIBIRU</span>
        )}
      </header>

      {p.inNibiru ? <Hub onWin={setWin} /> : <Away travelling={travelling} onTravel={travel} />}

      {win && (win.milestone ? <Milestone win={win} onClose={() => setWin(null)} /> : (
        <Celebration
          win={win}
          onNext={() => {
            setWin(null)
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 1. În afara festivalului                                            */
/* ------------------------------------------------------------------ */

function Away({ travelling, onTravel }: { travelling: boolean; onTravel: () => void }) {
  const steps = ['Caut semnalul GPS…', 'Te mutăm pe Promenadă…', 'Ai ajuns în NIBIRU']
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
            Adventures folosește locația ca să-ți dea quest-uri în zonele mai libere ale festivalului. Le rezolvi pe loc și
            primești XP, Nibiru Points și ștampile în pașaport.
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
          <p className={s.demoNote}>Demo · locația telefonului e mutată pe Promenada Nibiru</p>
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

function Hub({ onWin }: { onWin: (w: Win) => void }) {
  const p = useProgress()
  const offer = byId(p.offer)
  const active = byId(p.active)
  const [searching, setSearching] = useState(false)
  const allDone = p.done.length === QUESTS.length

  function ask() {
    const q = nextQuest(p)
    if (!q) return
    setSearching(true)
    setTimeout(() => {
      setSearching(false)
      setProgress({ offer: q.id })
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 200 : 1700)
  }
  const refuse = (q: Quest) => {
    const skipped = [...p.skipped.filter(id => id !== q.id), q.id]
    const next = nextQuest({ ...p, skipped, offer: null })
    setProgress({ skipped, offer: next && next.id !== q.id ? next.id : null })
  }

  const mode = searching ? 'search' : offer ? 'found' : 'idle'

  return (
    <div className={s.hub}>
      <PassportBand />
      <ShopButton />

      {active ? (
        <ActiveQuest q={active} onDone={() => onWin(complete(active))} />
      ) : offer && !searching ? (
        <Offer q={offer} onAccept={() => setProgress({ active: offer.id, offer: null })} onRefuse={() => refuse(offer)} />
      ) : (
        <section className={s.console}>
          <div className={s.consoleHead}>
            <span>Radar NIBIRU</span>
            <span className={s.legend}><i className={s.lgFree} />liber <i className={s.lgBusy} />aglomerat</span>
          </div>
          <Radar mode={mode} />
          {allDone ? (
            <div className={s.allDone}>
              <strong>Ai terminat toate quest-urile de azi.</strong>
              <span>Revino mâine pentru altele noi.</span>
            </div>
          ) : (
            <button className={`${s.ask} ${searching ? s.asking : ''}`} onClick={ask} disabled={searching}>
              <span className={s.askLabel}>{searching ? 'Caut o zonă liberă…' : 'Cere quest'}</span>
              <span className={s.askIcon}><IcArrowRight size={22} strokeWidth={2.6} /></span>
              <i className={s.askProgress} />
            </button>
          )}
          <p className={s.askNote}>Quest-urile te trimit în zonele mai libere, alese după pașaportul tău.</p>
        </section>
      )}

      <Stamps />
      <Rewards />

      <div className={s.demoTools}>
        <button onClick={() => setProgress({ inNibiru: false, offer: null, active: null })}>Ieși din NIBIRU (demo)</button>
        <button onClick={resetProgress}>Resetează demo-ul</button>
      </div>
    </div>
  )
}

function PassportBand() {
  const p = useProgress()
  const level = levelOf(p.xp)
  const inLevel = p.xp % XP_PER_LEVEL
  const next = (Math.floor(level / REWARD_EVERY) + 1) * REWARD_EVERY
  const toGo = next - level
  return (
    <section className={s.band}>
      <div className={s.level}>
        <small>Nivel</small>
        <strong>{level}</strong>
      </div>
      <div className={s.xp}>
        <div className={s.xpTop}>
          <span>Pașaportul tău</span>
          <span className={s.mono}>{inLevel}/{XP_PER_LEVEL} XP</span>
        </div>
        <div className={s.bar}><i style={{ width: `${inLevel}%` }} /></div>
        <div className={s.xpBottom}>
          <span><b className={s.coin}>N</b>{p.np} Nibiru Points</span>
          <span>{p.done.length} {p.done.length === 1 ? 'ștampilă' : 'ștampile'}</span>
        </div>
      </div>
      <div className={s.milestone}>
        <span>Cadou gratuit la nivelul {next}</span>
        <div className={s.pips} aria-label={`${REWARD_EVERY - toGo} din ${REWARD_EVERY} niveluri`}>
          {Array.from({ length: REWARD_EVERY }, (_, i) => <i key={i} className={i < REWARD_EVERY - toGo ? s.pipOn : ''} />)}
        </div>
      </div>
    </section>
  )
}

function QuestHead({ q }: { q: Quest }) {
  const Icon = KIND_ICON[q.kind]
  return (
    <div className={s.qHead}>
      <span className={s.kind}><Icon size={15} />{q.tag}</span>
      <span className={s.gain}>+{q.xp} XP · +{q.np} NP</span>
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

function ActiveQuest({ q, onDone }: { q: Quest; onDone: () => void }) {
  return (
    <article className={`${s.quest} ${s.dealt}`} style={accent(q)} key={q.id}>
      <QuestHead q={q} />
      <div className={s.qBody}>
        <p className={s.eyebrow}>În desfășurare · {q.place}</p>
        <h2>{q.title}</h2>
        <p className={s.qText}>{q.text}</p>
        {q.kind === 'qr' && <QrCheck q={q} onDone={onDone} />}
        {q.kind === 'text' && <TextCheck q={q} onDone={onDone} hint="Are cabine colorate și se vede de pe plajă." />}
        {q.kind === 'cod' && <TextCheck q={q} onDone={onDone} code hint="Demo: parola de pe cartonașul barmanului e ORBITA." />}
        {q.kind === 'gps' && <GpsCheck onDone={onDone} />}
        {q.kind === 'alegere' && <ChoiceCheck q={q} onDone={onDone} />}
        <div className={s.activeFoot}>
          {q.kind !== 'alegere' && <Route q={q} />}
          <button className={s.giveUp} onClick={() => setProgress({ active: null })}>Renunț</button>
        </div>
      </div>
    </article>
  )
}

/** Mică pauză ca să se vadă bifa verde înainte de felicitare. */
function useFinish(onDone: () => void) {
  const [ok, setOk] = useState(false)
  const finish = () => {
    setOk(true)
    navigator.vibrate?.(30)
    setTimeout(onDone, 650)
  }
  return [ok, finish] as const
}

function QrCheck({ q, onDone }: { q: Quest; onDone: () => void }) {
  const [scanning, setScanning] = useState(false)
  const [ok, finish] = useFinish(onDone)
  return (
    <div className={s.check}>
      <div className={`${s.viewfinder} ${scanning ? s.scanning : ''} ${ok ? s.okBox : ''}`}>
        <i className={s.corners} />
        <i className={s.scanline} />
        {ok ? <IcCheck size={54} /> : <span>Îndreaptă camera spre codul QR de pe bar</span>}
      </div>
      <button
        className={s.primary}
        disabled={scanning || ok}
        onClick={() => {
          setScanning(true)
          setTimeout(finish, 1400)
        }}
      >
        <IcScan size={20} />{scanning ? 'Se scanează…' : 'Scanează codul (demo)'}
      </button>
      <TextCheck q={q} onDone={onDone} code compact label="Sau scrie codul de sub QR" hint="Demo: codul de sub QR e LUNO27." />
    </div>
  )
}

function TextCheck({ q, onDone, hint, code, compact, label }: { q: Quest; onDone: () => void; hint: string; code?: boolean; compact?: boolean; label?: string }) {
  const [value, setValue] = useState('')
  const [tries, setTries] = useState(0)
  const [wrong, setWrong] = useState(false)
  const [ok, finish] = useFinish(onDone)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!value.trim()) return
    if (isRight(q, value)) return finish()
    setTries(t => t + 1)
    setWrong(true)
    navigator.vibrate?.([20, 40, 20])
    setTimeout(() => setWrong(false), 450)
  }
  return (
    <form className={`${s.answer} ${compact ? s.compact : ''}`} onSubmit={submit}>
      <label>
        <span>{label ?? (code ? 'Parola zilei' : 'Răspunsul tău')}</span>
        <div className={`${s.field} ${wrong ? s.shake : ''} ${ok ? s.fieldOk : ''}`}>
          <input
            value={value}
            onChange={e => setValue(code ? e.target.value.toUpperCase() : e.target.value)}
            placeholder={code ? 'ex. ABC123' : 'Scrie aici'}
            autoCapitalize={code ? 'characters' : 'off'}
            autoComplete="off"
            spellCheck={false}
            className={code ? s.mono : ''}
            readOnly={ok}
          />
          <button type="submit" aria-label="Verifică" disabled={ok}>{ok ? <IcCheck size={20} /> : <IcArrowRight size={20} strokeWidth={2.4} />}</button>
        </div>
      </label>
      {tries > 0 && !ok && <p className={s.wrong}>Nu e asta. Mai încearcă.</p>}
      {(tries > 1 || code) && !ok && <p className={s.hint}>{hint}</p>}
    </form>
  )
}

function GpsCheck({ onDone }: { onDone: () => void }) {
  const START = 320
  const [dist, setDist] = useState(START)
  const [walking, setWalking] = useState(false)
  const [ok, finish] = useFinish(onDone)
  const raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  function walk() {
    setWalking(true)
    const t0 = performance.now()
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 3200)
      setDist(Math.round(START * (1 - k * (2 - k))))
      if (k < 1) raf.current = requestAnimationFrame(tick)
      else finish()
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

function ChoiceCheck({ q, onDone }: { q: Quest; onDone: () => void }) {
  const [picked, setPicked] = useState<number | null>(null)
  const [bad, setBad] = useState<number[]>([])
  const [, finish] = useFinish(onDone)
  return (
    <div className={s.choices}>
      {q.options!.map((o, i) => {
        const right = picked === i && i === q.correct
        return (
          <button
            key={o}
            className={`${s.choice} ${right ? s.choiceOk : ''} ${bad.includes(i) ? s.choiceBad : ''}`}
            disabled={bad.includes(i) || picked === q.correct}
            onClick={() => {
              setPicked(i)
              if (i === q.correct) finish()
              else {
                setBad(b => [...b, i])
                navigator.vibrate?.([20, 40, 20])
              }
            }}
          >
            <b>{String.fromCharCode(65 + i)}</b>{o}
            {right && <IcCheck size={18} />}
            {bad.includes(i) && <IcClose size={18} />}
          </button>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 4. Ștampile și recompense                                           */
/* ------------------------------------------------------------------ */

function Stamps() {
  const p = useProgress()
  return (
    <section className={s.section}>
      <div className={s.secHead}>
        <h3>Ștampilele tale</h3>
        <span className={s.mono}>{p.done.length}/{QUESTS.length}</span>
      </div>
      <div className={s.stamps}>
        {QUESTS.map((q, i) => {
          const got = p.done.includes(q.id)
          return (
            <div key={q.id} className={`${s.stamp} ${got ? s.got : ''}`} style={{ ...accent(q), '--r': `${[-8, 6, -3, 9, -6][i]}deg` } as CSSProperties}>
              {got ? (
                <>
                  <small>NIBIRU</small>
                  <strong>{q.stamp}</strong>
                  <small>12·12·26</small>
                </>
              ) : (
                <span>?</span>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}

function Rewards() {
  const p = useProgress()
  if (!p.rewards.length) return null
  return (
    <section className={s.section}>
      <div className={s.secHead}><h3>Recompensele tale</h3></div>
      {p.rewards.map((r, i) => (
        <div key={i} className={s.voucher}>
          <div>
            <small>Voucher · {r.source}</small>
            <strong>{r.title}</strong>
          </div>
          <span className={s.mono}>{r.code}</span>
        </div>
      ))}
    </section>
  )
}
