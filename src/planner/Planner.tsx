import { lazy, useEffect, useEffectEvent, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { ArrowLeft, ArrowRight, Check, ChevronRight, Footprints, Info, Sparkles, Utensils } from 'lucide-react'
import { getProgress } from '../passport/progress'
import { Button } from '../ui/Button'
import { finish, itemById, minutes, replacement } from './evening'
import { type Itinerary, VARIANTS } from './itineraries'
import { nice } from './plan'
import { EntryCard, SponsorTag, StopArt } from './PlanArt'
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
type ChoiceProps = {
  plan:Itinerary; size:number; onChoose:()=>void
  report:ReturnType<typeof useVariants>['report']
}
function Choice({plan,size,onChoose,report}:ChoiceProps) {
  const {stops,variant,total}=plan
  const meal=stops.find(stop=>itemById(stop.station)?.kind==='street')
  const campaign=meal?.sponsorship?.campaignId
  const ref=useRef<HTMLSpanElement>(null)
  const seen=useEffectEvent(()=>report(plan,'impressions'))
  useEffect(()=>{
    if(!campaign || !ref.current)return
    if(typeof IntersectionObserver==='undefined'){seen();return}
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting && e.intersectionRatio>=.5)){
        observer.disconnect()
        seen()
      }
    },{threshold:.5})
    observer.observe(ref.current)
    return ()=>observer.disconnect()
  },[campaign])
  if(!stops.length)return <div className={s.empty}>
    <strong>{variant}</strong><p>{plan.tips[0]}</p>
  </div>
  const activities=stops.filter(stop=>itemById(stop.station)?.kind==='activity')
  const activity=activities.find(stop=>stop.cost)??activities[0]
  const art=variant==='Economic' && meal ? meal : activity??stops[0]
  return <button className={s.choice} onClick={()=>{
    if(campaign)report(plan,'impressions')
    onChoose()
  }}>
    <span className={s.choiceTop}>
      <StopArt stop={art}/>
      <span className={s.content}>
        <strong>{variant}</strong>
        <span className={s.preview}>{activity?.place ?? (meal?'Pauză de masă':art.place)}</span>
      </span>
      <span className={s.price}>
        <b aria-label={price(total)+' în total'}>{price(total)}</b>
        {size>1 && total>0 && <small>{price(total/size)}/pers.</small>}
      </span>
    </span>
    {meal && <span className={s.meal} data-ad={!!meal.sponsorship} ref={ref}>
      <span><Utensils size={15} aria-hidden="true"/><span>{meal.what} la <b>{meal.place}</b></span></span>
      {meal.sponsorship && <SponsorTag/>}
      {meal.sponsorship?.title && <span className={s.offer}>{meal.sponsorship.title}</span>}
    </span>}
    <span className={s.row}>
      <small>{stops.length} {stops.length===1?'oprire':'opriri'} · până la {finish(stops.at(-1)!)}</small>
      <ArrowRight size={19} aria-hidden="true"/>
    </span>
  </button>
}
function Timeline({saved}:{saved:SavedEvening}) {
  const {input,index} = saved.evening
  const {stops,total} = saved.plan
  return <>
    <div className={s.summary} aria-label="Costul planului">
      <div>{input.size===1?'Total estimat':'Total pentru '+input.size+' persoane'}<strong>{price(total)}</strong></div>
      {input.size>1 && <div>De persoană<strong>{price(total/input.size)}</strong></div>}
    </div>
    <ol className={s.timeline} aria-label="Opririle planului">
      {stops.map((stop,i)=>{
        const travel = i ? minutes(stop.time)-minutes(finish(stops[i-1])) : 0
        return <li key={stop.station} aria-current={index===i?'step':undefined} data-past={i<index}>
          {travel>0 && <div className={s.gap}><Footprints size={15}/>15 min de mers{travel>15 && ' · '+(travel-15)+' min pauză'}</div>}
          <div className={s.stop} data-ad={!!stop.sponsorship}>
            <StopArt stop={stop}/>
            <div className={s.content}>
              <div className={s.when}>
                <time>{i<index && <Check size={14}/>} {stop.time} – {finish(stop)}</time>
                {stop.sponsorship && <SponsorTag/>}
              </div>
              <div className={s.row}><strong>{stop.place}</strong><b>{price(stop.cost)}</b></div>
              <small>{stop.what}{stop.cost>0 && <> · {input.size} × {price(stop.cost/input.size)}</>}</small>
              {stop.sponsorship?.title && <small className={s.offer}>{stop.sponsorship.title} · Oferta nu este scăzută din total.</small>}
            </div>
          </div>
        </li>
      })}
    </ol>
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
  const [search, setSearch]=useSearchParams()
  const [picking,setPicking] = useState(!active || search.get('ads')==='1')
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
      <button onClick={back} aria-label={selected?'Înapoi la variante':'Înapoi acasă'}><ArrowLeft size={19}/></button>
      Fă-mi planul
      <span role="status">{(pending || source==='ai') && <Sparkles size={14}/>} {status}</span>
    </header>
    <h1>{selected?<>Planul <span>tău</span></>:<>Ce facem <span>azi?</span></>}</h1>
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
        <small>{nice(input.from)} · {input.size>1?'Grup de '+input.size:'O persoană'}</small>
      </div>
      <div className={s.list} aria-busy={pending}>
        {pending ? VARIANTS.map(variant=><div key={variant} className={s.placeholder}>
          <div/><span><strong>{variant}</strong><small>{styles[variant]}</small></span></div>)
          : plans.every(p=>!p.stops.length) ? <div className={s.empty} role="status">
            <strong>Nu încape un traseu în acest interval.</strong>
            <p>{input.meal?'Încearcă un interval mai lung sau elimină masa din Personalizează.':'Alege un alt interval sau verifică disponibilitatea mai târziu.'}</p>
          </div> : plans.map(plan=><Choice key={plan.variant} plan={plan} size={input.size} report={options.report} onChoose={()=>{
            const same=active && JSON.stringify(active.evening.input)===JSON.stringify(input) &&
              active.variant===plan.variant && JSON.stringify(active.plan.stops)===JSON.stringify(plan.stops)
            if(!same){
              savePlan(selectPlan(plan,input,options.source))
              options.report(plan,'plans')
            }
            if(search.has('ads'))setSearch({}, {replace:true})
            setPicking(false)
          }}/>)}
      </div>
      {pending && <button className={s.local} onClick={options.useLocal}>Continuă fără AI</button>}
      {canRetry && <div className={s.retry}>AI indisponibil · Variante locale<button onClick={options.retry}>Reîncearcă</button></div>}
    </>}
    <div className={s.note}><Info size={15}/><span>Program și prețuri demo. Planul nu rezervă locuri și nu include accesul pe Promenadă.</span></div>
    {selected && <div className={s.action}>{blocked?.index===selected.evening.index
      ? <Button className={s.cta} onClick={()=>setPicking(true)}>Alege alt plan <ArrowRight size={20}/></Button>
      : <Button className={s.cta} onClick={()=>navigate('/map/plan')}>Vezi traseul <ArrowRight size={20}/></Button>}</div>}
    <Link className={s.home} to="/">Înapoi la Acasă</Link>
    {options.demo && <Link to="/ads" className={s.home}>Înapoi la NIBIRU Ads <ArrowRight size={16}/></Link>}
  </main>
}
