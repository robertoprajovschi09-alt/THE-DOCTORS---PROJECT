import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { IcArrowRight, IcCheck, IcChevronLeft, IcChevronRight, IcClose } from '../ui/icons'
import {
  EMPTY, MONTHS, QUESTIONS, buildPlan, iso, nice, nights, savePlan, useSavedPlan,
  type Answers, type Plan, type Question,
} from './plan'
import s from './Planner.module.css'

const STEPS = QUESTIONS.length + 1 // datele + 5 întrebări

/* ------------------------------------------------------------------ */
/* Cardul de pe Home                                                   */
/* ------------------------------------------------------------------ */

export function PlannerCard() {
  const saved = useSavedPlan()
  const [open, setOpen] = useState(false)
  return (
    <section className={s.cardWrap}>
      <button className={s.card} onClick={() => setOpen(true)} aria-haspopup="dialog">
        <div className={s.cardTop}>
          <span className={s.badge}>Planificator</span>
          <span className={s.cardTime}>{saved ? 'Planul tău e gata' : '6 întrebări · 1 minut'}</span>
        </div>
        <h2 className={s.cardTitle}>
          {saved ? <>Ziua ta la NIBIRU,<br />{nice(saved.answers.from)} – {nice(saved.answers.to)}</> : <>Îți facem ziua<br />la NIBIRU.</>}
        </h2>
        <div className={s.track} aria-hidden="true">
          {(saved?.plan.stops.slice(0, 4) ?? [{ time: '14:00' }, { time: '18:00' }, { time: '22:00' }, { time: '00:30' }]).map((st, i) => (
            <span key={i} style={{ '--i': i } as CSSProperties}><i />{st.time}</span>
          ))}
        </div>
        <p className={s.cardText}>
          {saved
            ? `${saved.plan.stops.length} opriri · ${saved.plan.total} lei estimat · ${saved.plan.stops.map(x => x.place).slice(0, 2).join(', ')}…`
            : 'Spune-ne când vii, cu cine și ce vrei să eviți. Îți așezăm activitățile fără cozi și fără drumuri inutile.'}
        </p>
        <span className={s.cardCta}>
          {saved ? 'Vezi planul' : 'Fă-mi planul'}
          <IcArrowRight size={18} strokeWidth={2.4} />
        </span>
      </button>
      {open && <PlannerSheet onClose={() => setOpen(false)} />}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Pop-up-ul                                                           */
/* ------------------------------------------------------------------ */

function PlannerSheet({ onClose }: { onClose: () => void }) {
  const saved = useSavedPlan()
  const [answers, setAnswers] = useState<Answers>(saved?.answers ?? EMPTY)
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState<'fwd' | 'back'>('fwd')
  const [phase, setPhase] = useState<'ask' | 'build' | 'plan'>(saved ? 'plan' : 'ask')
  const [plan, setPlan] = useState<Plan | null>(saved?.plan ?? null)
  const [closing, setClosing] = useState(false)
  const sheet = useRef<HTMLDivElement>(null)

  const close = () => {
    setClosing(true)
    setTimeout(onClose, 260)
  }
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    sheet.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const q = step > 0 ? QUESTIONS[step - 1] : null
  const ready = q
    ? answers[q.id].length > 0 && (!answers[q.id].includes('d') || !!answers.other[q.id]?.trim())
    : !!answers.from && !!answers.to

  const go = (n: number) => {
    setDir(n > step ? 'fwd' : 'back')
    setStep(n)
  }
  const finish = () => {
    setPhase('build')
    const p = buildPlan(answers)
    setPlan(p)
    setTimeout(() => {
      setPhase('plan')
      savePlan({ answers, plan: p })
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 200 : 2300)
  }
  const restart = () => {
    savePlan(null)
    setAnswers(EMPTY)
    setPlan(null)
    setDir('back')
    setStep(0)
    setPhase('ask')
  }

  return createPortal(
    <div className={`${s.overlay} ${closing ? s.closing : ''}`} onClick={close}>
      <div
        ref={sheet}
        className={s.sheet}
        role="dialog"
        aria-modal="true"
        aria-label="Planificatorul Nibiru"
        tabIndex={-1}
        onClick={e => e.stopPropagation()}
      >
        <div className={s.grab} aria-hidden="true" />
        <header className={s.sheetHead}>
          <span className={s.sheetKicker}>Planificatorul Nibiru</span>
          <button className={s.x} onClick={close} aria-label="Închide"><IcClose size={20} /></button>
        </header>

        {phase === 'ask' && (
          <>
            <div className={s.progress} aria-label={`Pasul ${step + 1} din ${STEPS}`}>
              {Array.from({ length: STEPS }, (_, i) => <i key={i} className={i <= step ? s.on : ''} />)}
            </div>
            <div className={s.body}>
              <div key={step} className={`${s.step} ${dir === 'fwd' ? s.fwd : s.back}`}>
                <p className={s.num}>{String(step + 1).padStart(2, '0')} / {String(STEPS).padStart(2, '0')}</p>
                {q ? (
                  <QuestionStep q={q} answers={answers} setAnswers={setAnswers} />
                ) : (
                  <>
                    <h2 className={s.q}>Când vii și când pleci de la Nibiru?</h2>
                    <DateRange answers={answers} setAnswers={setAnswers} />
                  </>
                )}
              </div>
            </div>
            <footer className={s.foot}>
              {step > 0 ? <button className={s.backBtn} onClick={() => go(step - 1)}><IcChevronLeft size={20} />Înapoi</button> : <span />}
              <button className={s.next} disabled={!ready} onClick={() => (step < STEPS - 1 ? go(step + 1) : finish())}>
                {step < STEPS - 1 ? 'Continuă' : 'Construiește planul'}
                <IcArrowRight size={18} strokeWidth={2.4} />
              </button>
            </footer>
          </>
        )}

        {phase === 'build' && <Building />}
        {phase === 'plan' && plan && <PlanView plan={plan} answers={answers} onDone={close} onRestart={restart} />}
      </div>
    </div>,
    document.body,
  )
}

/* ---------------- Pasul 1: calendarul ---------------- */

const WEEK = ['L', 'Ma', 'Mi', 'J', 'V', 'S', 'D']
const FIRST = { y: 2027, m: 5 } // iunie 2027
const LAST = { y: 2027, m: 8 } // septembrie 2027

function DateRange({ answers, setAnswers }: { answers: Answers; setAnswers: (a: Answers) => void }) {
  const [month, setMonth] = useState(answers.from ? +answers.from.slice(5, 7) - 1 : 6) // iulie
  const [editing, setEditing] = useState<'from' | 'to'>(answers.from && !answers.to ? 'to' : 'from')
  const y = FIRST.y
  const days = new Date(y, month + 1, 0).getDate()
  const offset = (new Date(y, month, 1).getDay() + 6) % 7
  const { from, to } = answers

  const pick = (d: string) => {
    if (editing === 'from' || !from || d < from) {
      setAnswers({ ...answers, from: d, to: to && to >= d ? to : null })
      setEditing('to')
    } else {
      setAnswers({ ...answers, to: d })
      setEditing('from')
    }
  }
  const n = nights(from, to)

  return (
    <div className={s.dates}>
      <div className={s.fields}>
        <button className={`${s.field} ${editing === 'from' ? s.editing : ''}`} onClick={() => setEditing('from')}>
          <small>Venire</small>
          <strong>{nice(from)}</strong>
        </button>
        <span className={s.arrow}><IcArrowRight size={18} /></span>
        <button className={`${s.field} ${editing === 'to' ? s.editing : ''}`} onClick={() => setEditing('to')} disabled={!from}>
          <small>Plecare</small>
          <strong>{nice(to)}</strong>
        </button>
      </div>

      <div className={s.cal}>
        <div className={s.calHead}>
          <button onClick={() => setMonth(month - 1)} disabled={month <= FIRST.m} aria-label="Luna anterioară"><IcChevronLeft size={20} /></button>
          <strong>{MONTHS[month]} {y}</strong>
          <button onClick={() => setMonth(month + 1)} disabled={month >= LAST.m} aria-label="Luna următoare"><IcChevronRight size={20} /></button>
        </div>
        <div className={s.grid}>
          {WEEK.map(w => <span key={w} className={s.wd}>{w}</span>)}
          {Array.from({ length: offset }, (_, i) => <span key={'o' + i} />)}
          {Array.from({ length: days }, (_, i) => {
            const d = iso(y, month, i + 1)
            const edge = d === from || d === to
            const inside = from && to && d > from && d < to
            return (
              <button
                key={d}
                className={`${s.day} ${edge ? s.edge : ''} ${inside ? s.inside : ''} ${d === from && to ? s.start : ''} ${d === to ? s.end : ''}`}
                onClick={() => pick(d)}
                aria-pressed={edge}
                aria-label={`${i + 1} ${MONTHS[month]}`}
              >
                {i + 1}
              </button>
            )
          })}
        </div>
      </div>
      <p className={s.calNote}>
        {from && to ? `${n === 0 ? 'O zi' : `${n + 1} zile, ${n} ${n === 1 ? 'noapte' : 'nopți'}`} la NIBIRU` : editing === 'from' ? 'Alege ziua în care ajungi.' : 'Acum alege ziua în care pleci.'}
      </p>
    </div>
  )
}

/* ---------------- Pașii 2–6: variantele ---------------- */

function QuestionStep({ q, answers, setAnswers }: { q: Question; answers: Answers; setAnswers: (a: Answers) => void }) {
  const picked = answers[q.id]
  const toggle = (id: string) => {
    const next = q.multi ? (picked.includes(id) ? picked.filter(x => x !== id) : [...picked, id]) : [id]
    setAnswers({ ...answers, [q.id]: next })
  }
  return (
    <>
      <h2 className={s.q}>{q.title}</h2>
      {q.multi && <p className={s.multi}>Poți alege mai multe variante.</p>}
      <div className={s.options} role={q.multi ? 'group' : 'radiogroup'}>
        {q.options.map((o, i) => {
          const on = picked.includes(o.id)
          return (
            <div key={o.id} className={`${s.opt} ${on ? s.optOn : ''}`} style={{ '--i': i } as CSSProperties}>
              <button role={q.multi ? 'checkbox' : 'radio'} aria-checked={on} onClick={() => toggle(o.id)}>
                <b className={q.multi ? s.box : ''}>{on ? <IcCheck size={16} /> : String.fromCharCode(65 + i)}</b>
                <span>{o.label}{o.id === 'd' && <em> (scrie tu)</em>}</span>
              </button>
              {o.id === 'd' && on && (
                <input
                  autoFocus
                  className={s.own}
                  placeholder={q.id === 'time' ? 'ex. 16:30 – 23:00' : q.id === 'budget' ? 'ex. 350 lei' : 'Scrie aici'}
                  value={answers.other[q.id] ?? ''}
                  maxLength={80}
                  onChange={e => setAnswers({ ...answers, other: { ...answers.other, [q.id]: e.target.value } })}
                />
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}

/* ---------------- Construirea planului ---------------- */

function Building() {
  const lines = ['Verific aglomerația pe zone', 'Potrivesc activitățile cu bugetul', 'Așez opririle pe traseu']
  return (
    <div className={s.building} aria-live="polite">
      <div className={s.orbit} aria-hidden="true">
        <i /><i /><i />
      </div>
      <ul>
        {lines.map((l, i) => (
          <li key={l} style={{ '--i': i } as CSSProperties}>
            <span className={s.tick}><IcCheck size={14} /></span>{l}
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ---------------- Planul ---------------- */

const LABEL = (q: Question['id'], a: Answers) => {
  const id = a[q][0]
  if (!id) return ''
  if (id === 'd') return a.other[q] ?? ''
  return QUESTIONS.find(x => x.id === q)!.options.find(o => o.id === id)!.label
}

function PlanView({ plan, answers, onDone, onRestart }: { plan: Plan; answers: Answers; onDone: () => void; onRestart: () => void }) {
  const pct = plan.limit ? Math.min(100, Math.round((plan.total / plan.limit) * 100)) : null
  return (
    <div className={s.planBody}>
      <div className={s.planHero}>
        <p className={s.num}>Planul tău</p>
        <h2 className={s.planTitle}>{nice(answers.from)} – {nice(answers.to)}</h2>
        <div className={s.chips}>
          <span>{LABEL('time', answers)}</span>
          <span>{LABEL('company', answers)}</span>
          <span>{LABEL('budget', answers)}</span>
        </div>
      </div>

      <ol className={s.timeline}>
        {plan.stops.map((st, i) => (
          <li key={st.place} style={{ '--i': i } as CSSProperties}>
            <time>{st.time}</time>
            <span className={s.dot} />
            <div className={s.stop}>
              <strong>{st.place}</strong>
              <span>{st.what}</span>
              <div className={s.stopMeta}>
                <b>≈ {st.cost} lei</b>
                {st.note && <em>{st.note}</em>}
              </div>
            </div>
          </li>
        ))}
      </ol>

      <div className={s.budget}>
        <div className={s.budgetTop}>
          <span>Cost estimat</span>
          <strong>{plan.total} lei{plan.limit ? <small> din {plan.limit}</small> : null}</strong>
        </div>
        {pct !== null && <div className={s.budgetBar}><i style={{ width: `${pct}%` }} /></div>}
      </div>

      {plan.tips.length > 0 && (
        <ul className={s.tips}>
          {plan.tips.map(t => <li key={t}>{t}</li>)}
        </ul>
      )}

      <div className={s.planActions}>
        <button className={s.next} onClick={onDone}>Salvează planul <IcCheck size={18} /></button>
        <div className={s.planLinks}>
          <button onClick={onRestart}>Refă planul</button>
          <Link to="/adventures" onClick={onDone}>Deschide Quests</Link>
        </div>
      </div>
    </div>
  )
}
