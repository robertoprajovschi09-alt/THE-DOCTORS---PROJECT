import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronDown, ChevronRight, Minus, Plus, SlidersHorizontal, X } from 'lucide-react'
import { defaultSize, FIRST_DAY, GROUPS, LAST_DAY, type Group } from '../visit/profile'
import { nice } from './plan'
import { minutes, type Interest, type PlanInput } from './evening'
import s from './PlanControls.module.css'

const interests: Record<Interest, string> = {
  gastronomie: 'Gastronomie', sport: 'Sport', relaxare: 'Relaxare', explorare: 'Explorare',
}
const titles = {
  group: 'Cu cine vii?',
  time: 'În ce interval?',
  dates: 'Sosire și plecare',
  customize: 'Personalizează',
}
type Field = keyof typeof titles
type Props = { value: PlanInput; onChange: (next: PlanInput) => void }

function dates(from: string, to: string) {
  if (from === to) return nice(from)
  if (from.slice(0, 7) === to.slice(0, 7)) return Number(from.slice(8)) + '–' + nice(to)
  const compact = (day: string) => day.slice(8) + '.' + day.slice(5, 7)
  return compact(from) + '–' + compact(to)
}

function errorFor(field: Field, input: PlanInput) {
  if (field === 'time') {
    if (!input.start || !input.end) return 'Completează ambele ore.'
    const start = minutes(input.start), end = minutes(input.end)
    if (Math.min(start, end) < 17 * 60 || Math.max(start, end) > 27 * 60) return 'Alege ore între 17:00 și 03:00.'
    if (end <= start) return 'Ora de final trebuie să fie după ora de început.'
    if (end - start < 30) return 'Alege cel puțin 30 de minute.'
  }
  if (field === 'dates') {
    if (!input.from || !input.to) return 'Completează ambele date.'
    if (input.from < FIRST_DAY || input.to > LAST_DAY) return 'Alege date între 1 iunie și 30 septembrie 2027.'
    if (input.to < input.from) return 'Plecarea nu poate fi înaintea sosirii.'
  }
  if (field === 'customize' && !input.interests.length) return 'Alege cel puțin un interes.'
}

function Editor({ value, field, onChange, onClose }: Props & { field: Field; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState(value)
  const update = (patch: Partial<PlanInput>) => setDraft(current => ({ ...current, ...patch }))
  const error = errorFor(field, draft)
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])

  return <dialog ref={dialog} className={s.sheet} aria-labelledby="plan-editor-title" onCancel={onClose}
    onClick={e => { if (e.target === e.currentTarget) onClose() }}>
    <form onSubmit={e => {
      e.preventDefault()
      if (error) return
      if (draft !== value) onChange(draft)
      onClose()
    }}>
      <div className={s.heading}>
        <h2 id="plan-editor-title">{titles[field]}</h2>
        <button type="button" onClick={onClose} aria-label="Închide"><X size={21}/></button>
      </div>
      {field === 'group' && <>
        <div className={s.options}>
          {(Object.keys(GROUPS) as Group[]).map(group =>
            <button type="button" key={group} aria-pressed={draft.group === group}
              onClick={() => {
                if (group !== draft.group) update({ group, size: group === value.group ? value.size : defaultSize[group] })
              }}>
              {GROUPS[group]}{draft.group === group && <Check size={17}/>}
            </button>)}
        </div>
        {(draft.group === 'familie' || draft.group === 'prieteni') &&
          <div className={s.stepper}>
            <button type="button" disabled={draft.size <= 2} onClick={() => update({ size: draft.size - 1 })} aria-label="Scade numărul de persoane"><Minus size={20}/></button>
            <strong aria-live="polite">{draft.size} persoane</strong>
            <button type="button" disabled={draft.size >= 6} onClick={() => update({ size: draft.size + 1 })} aria-label="Crește numărul de persoane"><Plus size={20}/></button>
          </div>}
      </>}
      {field === 'time' && <>
        <div className={s.times}>
          <label>De la<input type="time" required value={draft.start} onChange={e => update({ start: e.target.value })}/></label>
          <label>Până la<input type="time" required value={draft.end} onChange={e => update({ end: e.target.value })}/></label>
        </div>
        <p>Poți alege între 17:00 și 03:00 a doua zi. Includem și timpul de mers între opriri.</p>
      </>}
      {field === 'dates' && <>
        <label>Sosire<input type="date" min={FIRST_DAY} max={LAST_DAY} required value={draft.from}
          onChange={e => update({ from: e.target.value, to: e.target.value > draft.to ? e.target.value : draft.to })}/></label>
        <label>Plecare<input type="date" min={draft.from || FIRST_DAY} max={LAST_DAY} required value={draft.to}
          onChange={e => update({ to: e.target.value })}/></label>
        <p>Planul este pentru seara sosirii. Pentru o singură zi, alege aceeași dată.</p>
      </>}
      {field === 'customize' && <>
        <p>Ce ai vrea să faci? Poți alege mai multe opțiuni.</p>
        <div className={s.options}>
          {(Object.keys(interests) as Interest[]).map(id => {
            const selected = draft.interests.includes(id)
            return <button type="button" key={id} aria-pressed={selected}
              onClick={() => update({ interests: selected ? draft.interests.filter(i => i !== id) : [...draft.interests, id] })}>
              {interests[id]}{selected && <Check size={17}/>}
            </button>
          })}
        </div>
        <button type="button" className={s.toggle} role="switch" aria-checked={draft.meal}
          onClick={() => update({ meal: !draft.meal })}>Include o masă pentru fiecare<span/></button>
        <button type="button" className={s.toggle} role="switch" aria-checked={draft.avoidCrowds}
          onClick={() => update({ avoidCrowds: !draft.avoidCrowds })}>Evită aglomerația<span/></button>
      </>}
      {error && <p className={s.error} role="alert">{error}</p>}
      <button className={s.apply} disabled={!!error} type="submit">Aplică <ArrowRight size={19}/></button>
      <button type="button" className={s.cancel} onClick={onClose}>Renunță</button>
    </form>
  </dialog>
}

export function PlanControls({ value, onChange }: Props) {
  const [field, setField] = useState<Field | null>(null)
  const group = value.group === 'prieteni' ? value.size + ' prieteni'
    : value.group === 'familie' ? 'Familie · ' + value.size : GROUPS[value.group]
  const choices = [
    ['group', 'Grup', group],
    ['time', 'Interval', value.start + '–' + value.end],
    ['dates', 'Perioadă', dates(value.from, value.to)],
  ] as const
  const summary = value.interests.map(id => interests[id]).join(', ')
  return <>
    <div className={s.panel}>
      <div className={s.fields}>
        {choices.map(([id, label, content]) =>
          <button type="button" key={id} aria-haspopup="dialog" aria-label={titles[id]+' '+content} onClick={() => setField(id)}>
            <span>{label} <ChevronDown size={11}/></span>
            <strong>{content}</strong>
          </button>)}
      </div>
      <button type="button" className={s.customize} aria-haspopup="dialog" onClick={() => setField('customize')}>
        <SlidersHorizontal size={16}/>Personalizează
        <span title={summary}>{interests[value.interests[0]]}{value.interests.length > 1 && ' +' + (value.interests.length - 1)}</span>
        <ChevronRight size={15}/>
      </button>
    </div>
    {field && <Editor field={field} value={value} onClose={() => setField(null)} onChange={onChange}/>}
  </>
}
