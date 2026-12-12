import { useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronRight, Dices, Footprints, Headphones, MapPin, Minus, Plus, Sparkles, Sunset, Utensils } from 'lucide-react'
import { Logo } from '../ui/icons'
import { Planet } from '../demo/Profiles'
import { activeDemo, switchProfile } from '../demo/session'
import { FIRST_DAY, LAST_DAY, DEMO_DATE, GROUPS, INTERESTS, defaultSize, saveVisit, useVisit, type Visit, type Group, type Interest } from './profile'
import s from './Welcome.module.css'

const headings = ['Cu cine vii?', 'Ce te atrage?', 'Când vii?']
const options = Object.keys(GROUPS) as Group[]
const icons = { muzica: Headphones, mancare: Utensils, aventura: Footprints, relaxare: Sunset, distractie: Dices }
const interestsList = Object.keys(INTERESTS) as Interest[]

export default function Welcome() {
  const navigate = useNavigate()
  const visit = useVisit()
  const [step, setStep] = useState(0)
  const [group, setGroup] = useState<Group | undefined>(visit?.group)
  const [size, setSize] = useState(visit?.size ?? 1)
  const [interests, setInterests] = useState(visit?.interests ?? [])
  const [dates, setDates] = useState(visit?.when === 'date')
  const [start, setStart] = useState(visit?.from ?? '')
  const [end, setEnd] = useState(visit?.to ?? '')
  const [error, setError] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [step])

  if (activeDemo) return <main className={s.page}>
    <Logo />
    <h1>Acum ești în demo.</h1>
    <p>Ai ales profilul {activeDemo.name}. Ca să personalizezi propria vizită, revino la profilul tău.</p>
    <button className={s.next} onClick={() => {
      try { switchProfile(null, '/start') } catch { setError('Permite stocarea în browser ca să schimbi profilul.') }
    }}>Personalizează vizita mea <ArrowRight /></button>
    {!!error && <p role="alert">{error}</p>}
    <Link className={s.later} to="/">Continuă cu {activeDemo.name}</Link>
  </main>

  function leave() {
    try { sessionStorage.setItem('nibiru.visit.later', '1') } catch { /* Optional */ }
    navigate('/', { replace: true })
  }

  function finish(when: Visit['when']) {
    if (!group || !interests.length) return
    const from = when === 'acum' ? DEMO_DATE : when === 'date' ? start : null
    const to = when === 'date' ? end || start : from
    if (when === 'acum') {
      // A fresh explicit arrival supersedes a previous “În afara NIBIRU” choice.
      try { localStorage.removeItem('nibiru.adventures.view') } catch { /* use the current visit */ }
    }
    const stored = saveVisit({ group, size, interests, when, from, to })
    navigate('/', { replace: true, state: { temporaryVisit: !stored } })
  }

  function toggle(id: Interest) {
    setInterests(previous => previous.includes(id) ? previous.filter(i => i !== id) :
      previous.length < 3 ? [...previous, id] : previous)
  }

  return <main className={s.page}>
    <header className={s.head}>
      <button aria-label="Înapoi" onClick={() => step === 0 ? navigate(visit ? '/profile' : '/', { replace: true }) : setStep(step - 1)}><ArrowLeft size={22} /></button>
      <span><Logo size={24} /> NIBIRU</span>
      <button onClick={leave}>{visit ? 'Renunță' : 'Mai târziu'}</button>
    </header>
    <div className={s.meter} role="progressbar" aria-label="Personalizează vizita" aria-valuenow={step + 1} aria-valuemax={3} aria-valuemin={1}>
      {headings.map((label, i) => <i key={label} data-on={step >= i} />)}
    </div>
    <section key={step} className={s.stage}>
      <div className={s.eyebrow}>Vizita mea <span>0{step+1} / 03</span></div>
      <h1 ref={heading} tabIndex={-1}>{headings[step]}</h1>
      {step === 0 && <>
        <p>Îți propunem locuri și questuri potrivite pentru toți cei cu care vii.</p>
        <div className={s.groupGrid}>
          {options.map(id => <button key={id} className={s.tile + ' ' + s[id]} aria-pressed={group === id}
            onClick={() => { if (id !== group) setSize(defaultSize[id]); setGroup(id); setStep(1) }}>
            <Planet kind={id} />
            <strong>{GROUPS[id]}</strong>
            <span>{id === group ? <Check size={18} strokeWidth={3} /> : <ArrowUpRight size={18} strokeWidth={3} />}</span>
          </button>)}
        </div>
        <p className={s.note}>Poți schimba răspunsurile oricând din Profil.</p>
        {visit && <button className={s.off} onClick={() => { saveVisit(null); leave() }}>Revino la varianta fără personalizare</button>}
      </>}
      {step === 1 && group && <>
        <p>Alege până la 3 interese. Începem cu primul.</p>
        {(group === 'familie' || group === 'prieteni') &&
          <div className={s.count}>
            <strong>{GROUPS[group]} · Câți sunteți?</strong>
            <button aria-label="Scade numărul de persoane" disabled={size <= 2} onClick={() => setSize(size - 1)}><Minus size={17} /></button>
            <b aria-live="polite">{size}</b>
            <button aria-label="Crește numărul de persoane" disabled={size >= 6} onClick={() => setSize(size + 1)}><Plus size={17} /></button>
          </div>}
        <div className={s.choices}>
          {interestsList.map(id => {
            const Icon = icons[id]
            const selected = interests.indexOf(id)
            return <button key={id} className={s.choice + ' ' + s[id]} aria-pressed={selected !== -1}
              disabled={selected < 0 && interests.length >= 3} onClick={() => toggle(id)}>
              <span><Icon size={21}/></span>{INTERESTS[id]}<b>{selected < 0 ? <Plus size={16}/> : selected + 1}</b>
            </button>
          })}
        </div>
        <button className={s.next} disabled={!interests.length} onClick={() => setStep(2)}>Continuă <ArrowRight size={20} /></button>
      </>}
      {step === 2 && group && <>
        <p>{GROUPS[group]} · {size === 1 ? '1 persoană' : size + ' persoane'} · {interests.map(i => INTERESTS[i]).join(', ')}</p>
        <div className={s.choices}>
          <button className={s.choice + ' ' + s.mancare} onClick={() => finish('acum')}><span><MapPin size={21}/></span>
            <strong>Sunt deja aici<small>Zi demo · 19 iulie 2027</small></strong><ChevronRight size={19} /></button>
          <button className={s.choice + ' ' + s.muzica} aria-expanded={dates} onClick={() => setDates(!dates)}>
            <span><CalendarDays size={21}/></span><strong>Am stabilit perioada<small>Iunie – septembrie 2027</small></strong><ChevronRight size={19}/></button>
          {dates && <form className={s.dates} onSubmit={event => { event.preventDefault(); finish('date') }}>
            <label>Sosire<input type="date" min={FIRST_DAY} max={LAST_DAY} required value={start}
              onChange={event => { const day = event.target.value; setStart(day); if (end < day || end === start) setEnd(day) }} /></label>
            <label>Plecare<input type="date" min={start || FIRST_DAY} max={LAST_DAY} value={end} onChange={e => setEnd(e.target.value)}/></label>
            <button type="submit" className={s.next} disabled={!start}>Vezi recomandările <ArrowRight size={20} /></button>
          </form>}
          <button className={s.choice + ' ' + s.relaxare} onClick={() => finish('decid')}><span><Sparkles size={21}/></span>
            <strong>Încă nu știu<small>Aleg datele în planificator</small></strong><ChevronRight size={19} /></button>
        </div>
        <p className={s.note}>Preferințele se păstrează în acest browser. Locația este simulată, fără GPS.</p>
      </>}
    </section>
  </main>
}
