import { lazy, useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { ArrowLeft, ArrowRight, Check, ChevronRight, Footprints, Info, Sparkles } from 'lucide-react'
import { PlannerSponsored } from '../ads/PlannerSponsored'
import { getProgress } from '../passport/progress'
import { Button } from '../ui/Button'
import { finish, itemById, minutes, replacement } from './evening'
import { type Itinerary, type Visit, VARIANTS } from './itineraries'
import { nice } from './plan'
import { EntryCard, StopArt } from './PlanArt'
import { PlanControls } from './PlanControls'
import { isEvening, savePlan, useSavedPlan, type SavedEvening } from './storage'
import { initialInput, selectPlan, useAvailability, useVariants } from './useEvening'
import s from './Evening.module.css'

const RouteView = lazy(() => import('./RouteView'))
const price = (amount:number) => amount ? amount.toLocaleString('ro-RO') + ' lei' : 'Gratuit'

function ActiveCard({saved}:{saved:SavedEvening}) {
  const {zones} = useAvailability()
  const {input, index} = saved.evening
  const change = replacement(saved.plan,index,input,zones)
  return <EntryCard size={input.size} stop={saved.plan.stops[index]} warning={change?.reason}/>
}

export function PlannerCard() {
  const saved = useSavedPlan()
  return isEvening(saved) ? <ActiveCard saved={saved}/> : <EntryCard size={0}/>
}

export function PlanMapPage() {
  const saved = useSavedPlan()
  const navigate = useNavigate()
  const {zones} = useAvailability()
  if (!isEvening(saved)) return <Navigate to="/" replace/>
  const {input, index} = saved.evening
  const change = replacement(saved.plan,index,input,zones)
  const showPlan = () => navigate('/plan', {replace:true})
  const advance = () => {
    if (index + 1 >= saved.plan.stops.length) {
      savePlan(null)
    } else {
      savePlan({...saved, evening:{...saved.evening,index:index+1}})
      if (change?.index === index+1) showPlan()
    }
  }
  return <RouteView plan={saved.plan} index={index} size={input.size}
    warning={change?.index === index ? change.reason : undefined} onAdvance={advance} onPlan={showPlan}/>
}

const styles = {
  Economic:'Mai multe activități gratuite',
  Echilibrat:'Un mix de mișcare și relaxare',
  Descoperire:'Încearcă experiențe noi',
}
function highlight(plan:Itinerary) {
  const {variant,stops} = plan
  const meal = stops.find(stop=>itemById(stop.station)?.kind === 'street')
  const activities = stops.filter(stop=>itemById(stop.station)?.kind === 'activity')
  const featured = variant === 'Economic' ? meal : activities.find(stop=>stop.cost)
  const art = featured ?? activities[0] ?? stops[0]
  const other = (variant !== 'Economic' && meal) || activities.find(stop=>stop !== art)
  const label = (stop:Visit) => itemById(stop.station)?.kind === 'activity' ? stop.place : stop.what + ' la ' + stop.place
  return {art, text:[label(art),other && label(other)].filter(Boolean).join(' · ')}
}
function Choice({plan, onChoose}:{plan:Itinerary; onChoose:()=>void}) {
  if (!plan.stops.length) return <div className={s.empty}>
    <strong>{plan.variant}</strong><p>{plan.tips[0]}</p>
  </div>
  const {art,text} = highlight(plan)
  return <button className={s.choice} onClick={onChoose}>
    <StopArt stop={art}/>
    <span className={s.content}>
      <span className={s.row}><strong>{plan.variant}</strong><b>{price(plan.total)}</b></span>
      <span className={s.preview}>{text}</span>
      <span className={s.row}><small>{plan.stops.length} {plan.stops.length === 1 ? 'oprire' : 'opriri'} · până la {finish(plan.stops.at(-1)!)}</small><ArrowRight size={17}/></span>
    </span>
  </button>
}
function Timeline({saved}:{saved:SavedEvening}) {
  const {input,index} = saved.evening
  const {stops,total} = saved.plan
  return <>
    <ol className={s.timeline}>
      {stops.map((stop,i)=>{
        const travel = i ? minutes(stop.time)-minutes(finish(stops[i-1])) : 0
        return <li key={stop.station} aria-current={index===i?'step':undefined} data-past={i<index}>
          {travel>0 && <div className={s.gap}><Footprints size={15}/>15 min de mers{travel>15 && ' · '+(travel-15)+' min pauză'}</div>}
          <div className={s.stop}>
            <StopArt stop={stop}/>
            <div className={s.content}>
              <time>{i<index && <Check size={14}/>} {stop.time} – {finish(stop)}</time>
              <div className={s.row}><strong>{stop.place}</strong><b>{price(stop.cost)}</b></div>
              <small>{stop.what}{stop.cost>0 && <> · {input.size} × {price(stop.cost/input.size)}</>}</small>
            </div>
          </div>
        </li>
      })}
    </ol>
    <div className={s.summary}>
      <div>Total pentru {input.size===1?'o persoană':'grup'}<strong>{price(total)}</strong></div>
      {input.size>1 && <div>De persoană<strong>{price(total/input.size)}</strong></div>}
    </div>
  </>
}

type Availability = ReturnType<typeof useAvailability>
function Adjustment({saved, availability}:{saved:SavedEvening; availability:Availability}) {
  const {index,input} = saved.evening
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  const [dismissed,setDismissed] = useState('')
  const change = replacement(saved.plan,index,input,availability.zones)
  if (!change) return null
  const {reason,proposal} = change
  const other = proposal?.stops[change.index]
  const delta = proposal ? proposal.total-saved.plan.total : 0
  async function accept() {
    if (!proposal || !other) return
    setBusy(true)
    try {
      const current = await getProgress()
      availability.apply(current)
      const fresh = replacement(saved.plan,index,input,current.zones)
      if (fresh?.index === change?.index && fresh?.proposal?.stops[fresh.index].station === other.station) {
        savePlan({...saved,plan:fresh.proposal})
        setMessage('')
      } else setMessage('Disponibilitatea s-a schimbat. Verifică noua sugestie.')
    } catch { setMessage('Nu am putut verifica locurile. Încearcă din nou.') }
    finally { setBusy(false) }
  }
  return <aside className={s.alert} role="status">
    <strong>{reason}</strong>
    {other ? <>
      <p>{other.time} · {other.place} · {other.what} · {price(other.cost)} pentru grup
        {delta!==0 && <> ({delta>0?'+':''}{delta} lei)</>}</p>
      {dismissed===reason ? <button onClick={()=>setDismissed('')}>Revezi alternativa</button> :
        <div><button disabled={busy} onClick={accept}>{busy?'Verificăm…':'Acceptă '+other.place}</button>
          <button disabled={busy} onClick={()=>setDismissed(reason)}>Nu acum</button></div>}
      {message && <p>{message}</p>}
    </> : <p>Alege altă variantă sau schimbă intervalul.</p>}
  </aside>
}

export function PlannerPage() {
  const navigate = useNavigate()
  const saved = useSavedPlan()
  const active = isEvening(saved) ? saved : null
  const [input,setInput] = useState(()=>active?.evening.input ?? initialInput())
  const [picking,setPicking] = useState(!active)
  const selected = picking ? null : active
  const availability = useAvailability()
  const options = useVariants(input, availability.zones, !selected)
  const {plans,pending,canRetry} = options
  const source = selected?.evening.source ?? options.source
  const blocked = selected && replacement(selected.plan,selected.evening.index,input,availability.zones)
  const back = () => selected ? setPicking(true) : navigate('/')
  const status = pending ? 'Se generează…' : source === 'ai' ? 'Planuri AI' : 'Plan local'
  useEffect(()=>{window.scrollTo(0,0)},[picking])
  return <main className={s.page}>
    <header className={s.heading}>
      <button onClick={back} aria-label={selected?'Toate variantele':'Acasă'}><ArrowLeft size={19}/></button>
      Fă-mi planul
      <span role="status">{(pending || source==='ai') && <Sparkles size={14}/>} {status}</span>
    </header>
    <h1>Ce facem <span>azi?</span></h1>
    <PlanControls value={input} onChange={next=>{setInput(next);setPicking(true)}}/>
    {selected ? <>
      <div className={s.section}>
        <h2>{selected.plan.variant}</h2>
        <button onClick={()=>setPicking(true)}>Toate variantele <ChevronRight size={15}/></button>
      </div>
      <Adjustment availability={availability} saved={selected}/>
      <Timeline saved={selected}/>
    </> : <>
      <div className={s.section}>
        <h2>Alege planul</h2>
        <small>{input.from!==input.to && nice(input.from)+' · '}{input.size>1?'Preț pentru grup':'Preț individual'}</small>
      </div>
      <div className={s.list} aria-busy={pending}>
        {pending ? VARIANTS.map(variant=><div key={variant} className={s.placeholder}>
          <div/><span><strong>{variant}</strong><small>{styles[variant]}</small></span></div>)
          : plans.every(p=>!p.stops.length) ? <div className={s.empty} role="status">
            <strong>Nu încape un traseu în acest interval.</strong>
            <p>{input.meal?'Încearcă un interval mai lung sau elimină masa din Personalizează.':'Alege un alt interval sau verifică disponibilitatea mai târziu.'}</p>
          </div> : plans.map(plan=><Choice key={plan.variant} plan={plan} onChoose={()=>{
            savePlan(selectPlan(plan,input,options.source))
            setPicking(false)
          }}/>)}
      </div>
      {pending && <button className={s.local} onClick={options.useLocal}>Continuă fără AI</button>}
      {canRetry && <div className={s.retry}>AI indisponibil · Variante locale<button onClick={options.retry}>Reîncearcă</button></div>}
    </>}
    <div className={s.note}><Info size={15}/><span>Program, locuri și prețuri demo. Fără rezervare. Totalul exclude accesul pe Promenadă.</span></div>
    {selected && <div className={s.action}>{blocked?.index===selected.evening.index
      ? <Button className={s.cta} onClick={()=>setPicking(true)}>Alege alt plan <ArrowRight size={20}/></Button>
      : <Button className={s.cta} onClick={()=>navigate('/map/plan')}>Vezi traseul <ArrowRight size={20}/></Button>}</div>}
    <Link className={s.home} to="/">Înapoi la Acasă</Link>
    <PlannerSponsored/>
  </main>
}
