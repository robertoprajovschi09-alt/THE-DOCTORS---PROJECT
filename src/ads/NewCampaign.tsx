import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { IcArrowRight, IcCheck, IcChevronLeft, IcClose } from '../ui/icons'
import {
  AUDIENCE_FOOD, COMPANY, MODES, QUIET_DISCOUNT, RESTAURANT, SLOTS, addCampaign, audienceSize, estimate, fmt, lei,
  type Mode,
} from './adsData'
import { SponsoredCard } from './SponsoredCard'
import s from './NewCampaign.module.css'

const STEPS = ['Mod', 'Public', 'Buget', 'Ofertă'] as const

/** Crearea unei campanii: mod → public → buget → ofertă (cu previzualizarea din Planificator). */
export function NewCampaign({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [step, setStep] = useState(0)
  const [mode, setMode] = useState<Mode>('balanced')
  const [foods, setFoods] = useState<string[]>(['pizza'])
  const [slots, setSlots] = useState<string[]>(['evening'])
  const [company, setCompany] = useState<string[]>([])
  const [daily, setDaily] = useState(60)
  const [days, setDays] = useState(7)
  const [name, setName] = useState('Pizza pentru gașcă')
  const [title, setTitle] = useState('A doua pizza -50%')
  const [text, setText] = useState('Diavola + Margherita la 58 lei, pe terasa din Promenada Sud.')
  const [launched, setLaunched] = useState(false)
  const [closing, setClosing] = useState(false)

  const est = estimate(mode, daily, days)
  const people = audienceSize(foods, slots, mode)
  const ready = step === 1 ? foods.length > 0 && slots.length > 0 : step === 3 ? name.trim() !== '' && title.trim() !== '' : true

  const close = () => { setClosing(true); setTimeout(onClose, 240) }
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = ''; removeEventListener('keydown', onKey) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const launch = () => {
    addCampaign({
      id: 'c' + Date.now(), name: name.trim(), mode, foods, slots, company, daily, days, status: 'active',
      created: new Date().toISOString().slice(0, 10), offer: { title: title.trim(), text: text.trim() },
      stats: { impressions: 0, plans: 0, visits: 0, spent: 0 },
    })
    setLaunched(true)
  }
  const toggle = (list: string[], set: (v: string[]) => void, id: string) => set(list.includes(id) ? list.filter(x => x !== id) : [...list, id])

  return createPortal(
    <div className={`${s.overlay} ${closing ? s.closing : ''}`} onClick={close}>
      <div className={s.sheet} role="dialog" aria-modal="true" aria-label="Campanie nouă" onClick={e => e.stopPropagation()}>
        <header className={s.head}>
          <div>
            <small>Campanie nouă · {RESTAURANT.name}</small>
            <strong>{launched ? 'Campania rulează' : STEPS[step]}</strong>
          </div>
          <button className={s.x} onClick={close} aria-label="Închide"><IcClose size={20} /></button>
        </header>
        {!launched && (
          <ol className={s.steps}>
            {STEPS.map((t, i) => <li key={t} className={i < step ? s.done : i === step ? s.cur : ''}><i>{i < step ? <IcCheck size={12} /> : i + 1}</i>{t}</li>)}
          </ol>
        )}

        {launched ? (
          <Launched name={name} mode={mode} est={est} onDone={onDone} />
        ) : (
          <>
            <div className={s.body}>
              <div key={step} className={s.step}>
                {step === 0 && (
                  <>
                    <h2>Cum vrei să rulezi campania?</h2>
                    <p className={s.lead}>Afișările tale apar în <b>recomandările din Planificator</b>, la oamenii al căror pașaport se potrivește cu ce vinzi.</p>
                    <div className={s.modes} role="radiogroup">
                      {(Object.keys(MODES) as Mode[]).map((k, i) => {
                        const m = MODES[k], e = estimate(k, daily, days)
                        return (
                          <button key={k} role="radio" aria-checked={mode === k} className={`${s.mode} ${mode === k ? s.modeOn : ''}`} style={{ '--c': `var(--${m.color})`, '--i': i } as CSSProperties} onClick={() => setMode(k)}>
                            <span className={s.rings} data-mode={k} aria-hidden="true"><i /><i /><i /></span>
                            <span className={s.modeText}>
                              <span className={s.modeTop}><strong>{m.label}</strong><em>{m.short}</em></span>
                              <span>{m.text}</span>
                              <span className={s.modeNums}><b>{lei(e.cpm)}</b> / 1.000 afișări · <b>~{lei(e.costPerVisit)}</b> / vizită</span>
                            </span>
                            <span className={s.radio}><i /></span>
                          </button>
                        )
                      })}
                    </div>
                  </>
                )}

                {step === 1 && (
                  <>
                    <h2>Cui îi arătăm recomandarea?</h2>
                    <p className={s.lead}>Alegi din preferințele pe care oamenii le bifează în pașaportul NIBIRU.</p>
                    <Group title="Ce le place să mănânce" items={AUDIENCE_FOOD} picked={foods} onToggle={id => toggle(foods, setFoods, id)} />
                    <Group title="Când" items={SLOTS.map(x => ({ ...x, label: `${x.label} · ${x.hours}` }))} picked={slots} onToggle={id => toggle(slots, setSlots, id)} />
                    <Group title="Cu cine vin (opțional)" items={COMPANY} picked={company} onToggle={id => toggle(company, setCompany, id)} />
                    <div className={s.audience}>
                      <div className={s.gauge} aria-hidden="true"><i style={{ width: `${Math.min(100, (people / 30000) * 100)}%` }} /></div>
                      <p><b>≈ {fmt(people)} oameni pe zi</b> au un pașaport potrivit · mod {MODES[mode].label}</p>
                    </div>
                  </>
                )}

                {step === 2 && (
                  <>
                    <h2>Cât vrei să investești?</h2>
                    <p className={s.lead}>Plătești doar afișările. Vizitele le vezi separat, din QR-ul scanat la tine.</p>
                    <label className={s.slider}>
                      <span><small>Buget pe zi</small><strong>{daily} lei</strong></span>
                      <input type="range" min={20} max={300} step={5} value={daily} onChange={e => setDaily(+e.target.value)} style={{ '--p': `${((daily - 20) / 280) * 100}%` } as CSSProperties} />
                    </label>
                    <div className={s.daysRow}>
                      <small>Durată</small>
                      <div className={s.pills}>
                        {[3, 7, 14, 30].map(d => <button key={d} className={days === d ? s.pillOn : ''} onClick={() => setDays(d)}>{d} zile</button>)}
                      </div>
                    </div>
                    <div className={s.estimate}>
                      <div><small>Total</small><strong>{lei(est.spend)}</strong></div>
                      <div><small>Afișări estimate</small><strong>{fmt(est.impressions)}</strong></div>
                      <div><small>Vizite estimate</small><strong>{fmt(est.visits)}</strong></div>
                      <div><small>Cost / vizită</small><strong>{lei(est.costPerVisit)}</strong></div>
                    </div>
                    {RESTAURANT.quiet && <p className={s.discount}><b>-{QUIET_DISCOUNT * 100}%</b> la afișări: {RESTAURANT.zone} e o zonă liniștită acum.</p>}
                  </>
                )}

                {step === 3 && (
                  <>
                    <h2>Ce ofertă le arăți?</h2>
                    <div className={s.fields}>
                      <label><small>Numele campaniei (doar pentru tine)</small><input value={name} onChange={e => setName(e.target.value)} maxLength={40} /></label>
                      <label><small>Titlul ofertei</small><input value={title} onChange={e => setTitle(e.target.value)} maxLength={36} /></label>
                      <label><small>Descriere</small><textarea value={text} onChange={e => setText(e.target.value)} maxLength={90} rows={2} /></label>
                    </div>
                    <p className={s.previewLabel}>Așa apare în Planificator</p>
                    <div className={s.preview}>
                      <SponsoredCard campaign={{ offer: { title, text } }} matched={AUDIENCE_FOOD.filter(f => foods.includes(f.id)).map(f => f.label).slice(0, 2)} />
                    </div>
                  </>
                )}
              </div>
            </div>

            <footer className={s.foot}>
              {step > 0 ? <button className={s.backBtn} onClick={() => setStep(step - 1)}><IcChevronLeft size={18} />Înapoi</button> : <span className={s.summary}>{fmt(est.impressions)} afișări · {lei(est.spend)}</span>}
              <button className={s.next} disabled={!ready} onClick={() => (step < STEPS.length - 1 ? setStep(step + 1) : launch())}>
                {step < STEPS.length - 1 ? 'Continuă' : `Lansează · ${lei(est.spend)}`}
                <IcArrowRight size={16} strokeWidth={2.6} />
              </button>
            </footer>
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}

function Group({ title, items, picked, onToggle }: { title: string; items: { id: string; label: string }[]; picked: string[]; onToggle: (id: string) => void }) {
  return (
    <div className={s.group}>
      <small>{title}</small>
      <div className={s.chips}>
        {items.map(it => (
          <button key={it.id} role="checkbox" aria-checked={picked.includes(it.id)} className={picked.includes(it.id) ? s.chipOn : ''} onClick={() => onToggle(it.id)}>
            {picked.includes(it.id) && <IcCheck size={13} />}{it.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function Launched({ name, mode, est, onDone }: { name: string; mode: Mode; est: ReturnType<typeof estimate>; onDone: () => void }) {
  return (
    <div className={s.launched}>
      <div className={s.burst} aria-hidden="true"><i /><i /><i /><span><IcCheck size={40} /></span></div>
      <h2>{name}</h2>
      <p>Campania {MODES[mode].label} e activă. De acum apari în recomandările din Planificator ale oamenilor potriviți.</p>
      <div className={s.estimate}>
        <div><small>Afișări estimate</small><strong>{fmt(est.impressions)}</strong></div>
        <div><small>Vizite estimate</small><strong>{fmt(est.visits)}</strong></div>
      </div>
      <button className={s.next} onClick={onDone}>Vezi campaniile <IcArrowRight size={16} strokeWidth={2.6} /></button>
    </div>
  )
}
