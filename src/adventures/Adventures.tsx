import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeft, ArrowRight, ChevronRight, Clock3, Footprints, MapPin, Navigation, Pause, ScanLine } from 'lucide-react'
import { useQuestProfile } from '../passport/context'
import { getProgress, usePassport } from '../passport/progress'
import { coinsFor } from '../passport/rules'
import type { Action, Progress, Series } from '../passport/types'
import { currentPlan } from '../planner/storage'
import { usePrefs } from '../ui/prefs'
import { IcCheck } from '../ui/icons'
import { QUESTS, byId, byStation, completionDate, type Quest, type Win, type Station } from './quests'
import { activationPattern, locate, nearest, screens, screenLabel } from './venue'
import { leave, pause, gps, markRead, play, rememberSize, sizeToday, useQuests, syncProgress } from './session'
import { Celebration } from './Celebration'
import { Milestone } from './Milestone'
import { Scanner } from './Scanner'
import { Collage } from './Collage'
import { QuestArt } from './QuestArt'
import { Planet } from './Planet'
import s from './Adventures.module.css'
import v from './Journey.module.css'

const accent=(q:Quest)=>({'--c':'var(--'+q.color+')'}) as CSSProperties
const stepsFor=(p:Progress,id:Series)=>p.steps.filter(step=>step.id===id)
const done=(p:Progress,id:Series)=>p.stamps.some(row=>row.id===id)
const clock=(t:number)=>new Date(t).toLocaleTimeString('ro-RO',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Bucharest'})
type View = 'home'|'activation'|'catalog'|'scan'|'history'|'result'
const top=()=>window.scrollTo(0,0)

function Cover({point,tag,muted=false}:{point?:Station;tag:string;muted?:boolean}) {
  const img=point?.id==='museum'?'muzeu':point?.zone==='stage'?'arena':point?.quest==='beat' || point?.id==='wheel'?'parc':'promenada'
  return <div className={v.cover}>
    <img src={'/media/loc-'+img+'.webp'} alt="" />
    <span>{tag}</span><div><Planet size={78} muted={muted}/></div>
  </div>
}

function Consent({cancel,allow,guide=false}:{cancel:()=>void;allow:()=>void;guide?:boolean}) {
  const ref=useRef<HTMLDialogElement>(null)
  const [size,setSize]=useState(sizeToday)
  const missing=!guide && !sizeToday()
  useEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  return <dialog className={v.dialog} ref={ref} aria-labelledby="location-title" onCancel={cancel}>
    <MapPin size={28} color="var(--pink-text)"/>
    <h2 id="location-title">{guide?'Unde e cel mai apropiat ecran?':'Permiți localizarea pentru Quests?'}</h2>
    <p>{guide?'Folosim poziția o singură dată, pe telefon, ca să găsim cel mai apropiat ecran cu QR.':
      'Verificăm că ești în NIBIRU și îți propunem aventuri în zone mai libere. Cât timp aplicația e vizibilă, trimitem poziția pentru verificare. Nu păstrăm coordonatele sau traseul. Poți opri localizarea din Profil.'}</p>
    {!guide && <p>Fără localizare, Quests rămâne oprit. Restul aplicației funcționează în continuare.</p>}
    {missing && <fieldset><legend>Câte persoane sunteți?</legend><div className={v.people}>{[1,2,3,4,5,6].map(n=>
      <button key={n} aria-pressed={size===n} onClick={()=>setSize(n)}>{n}</button>)}</div></fieldset>}
    <button className={v.main} disabled={!guide && !size} onClick={()=>{if(missing && size)rememberSize(size);allow()}}>
      {guide?'Găsește ecranul':'Permite localizarea'}<ArrowRight size={18}/></button>
    <button className={v.link} onClick={cancel}>{guide?'Aleg de pe hartă':'Nu acum'}</button>
  </dialog>
}

function Intro({onScan}:{onScan:()=>void}) {
  const [guide,setGuide]=useState(false)
  const [busy,setBusy]=useState(false)
  const [route,setRoute]=useState<{pin:string;from?:string}|null>()
  const [error,setError]=useState('')
  async function find() {
    setGuide(false);setBusy(true)
    try {
      const fix=await gps()
      const pin=nearest(fix).id
      const from=locate(fix,Date.now())
      setRoute({pin,from:from===pin?undefined:from??(pin==='neon'?'gateEast':'gateWest')})
    } catch {
      setRoute(null);setError('Alege ecranul după locul în care te afli.')
    } finally {setBusy(false)}
  }
  return <section className={v.card}>
    <Cover muted tag="Quests inactive"/>
    <div className={v.body}>
      {route===undefined ? <>
        <h2>Începe aventura în NIBIRU</h2>
        <p>Scanează codul QR de pornire de pe un ecran din stațiune.</p>
        <button className={v.main} disabled={busy} onClick={()=>setGuide(true)}>
          <Navigation size={18}/>{busy?'Caut ecranul…':'Du-mă la cel mai apropiat cod QR'}</button>
      </> : route ? <>
        <h2>{screenLabel(route.pin)}</h2>
        <p>Caută ecranul de pornire lângă {route.pin==='south'?'globul The Planet':route.pin==='solia'?'standul SOLIA':'tunelul de lumini'}.</p>
        <Link className={v.main} to={'/map?pin='+route.pin+(route.from?'&from='+route.from:'')}><MapPin size={18}/>Vezi pe hartă</Link>
        <small>Poziție orientativă · Hartă demo</small>
      </> : <><h2>Ecrane de pornire</h2><p>{error||'Alege un ecran de pe hartă.'}</p>
      {screens.map(id=><Link className={v.row} to={'/map?pin='+id} key={id}>{screenLabel(id)}<ChevronRight size={18}/></Link>)}</>}
      <button className={v.link} disabled={busy} onClick={onScan}><ScanLine size={17}/>Sunt la ecran · Scanează QR</button>
    </div>
    {guide && <Consent guide cancel={()=>{setGuide(false);setRoute(null)}} allow={()=>void find()}/>}
  </section>
}

function Catalog({p,show}:{p:Progress;show:(id:Series)=>void}) {
  const [filter,setFilter]=useState('Toate')
  const {person}=useQuestProfile()
  const prefer=person?.quests??[]
  const rank=(q:Quest)=>(done(p,q.id)?10:0)+(prefer.includes(q.id)?prefer.indexOf(q.id):3)
  const list=QUESTS.filter(q=>filter==='Toate'||(filter==='Gratuite'?q.cost==='Gratuit':stepsFor(p,q.id).length>0 && !done(p,q.id))).sort((a,b)=>rank(a)-rank(b))
  return <section className={s.section}>
    <h2>Toate aventurile</h2>
    <div className={v.filters}>{['Toate','Gratuite','Începute'].map(k=><button key={k} aria-pressed={filter===k} onClick={()=>setFilter(k)}>{k}</button>)}</div>
    <div className={s.series}>{list.map(q=>
      <button key={q.id} data-series={q.id} onClick={()=>show(q.id)} className={s.tile} style={accent(q)}>
        <span className={s.tilePic}><QuestArt level={q.level}/></span>
        <span className={s.tileBody}><strong>{q.title}</strong><small>{q.duration} · {q.cost}</small></span>
        <span className={s.tileCount}>{done(p,q.id)?<IcCheck size={18} aria-label="Finalizat"/>:stepsFor(p,q.id).length+'/'+q.total}<ChevronRight size={17}/></span>
      </button>)}</div>
    {!list.length && <p>Încă nu ai aventuri începute.</p>}
  </section>
}

function ProgressLine({p,q}:{p:Progress;q:Quest}) {
  const n=stepsFor(p,q.id).length
  return <div className={v.progress}><div>{Array.from({length:q.total},(_,i)=><i key={i} data-done={i<n}/>)}</div>
    <b>{done(p,q.id)?q.total:n} din {q.total}</b></div>
}
function invitation(point:Station, size:number) {
  if(point.id==='museum')return size>1?'Găsiți casa planetelor. Pe care v-ați muta împreună?':'Găsește casa planetelor. Pe care ai locui?'
  if(point.id==='sunset')return size>1?'Prindeți apusul între palme. Păstrați poza pentru voi.':'Prinde apusul în rama de lângă mare.'
  if(point.id==='neon')return 'Găsește locul unde ziua doarme și noaptea se aprinde.'
  if(point.id==='basket' && size>1)return 'Cine înscrie primul trei coșuri? Puteți alege și proba adaptată.'
  if(point.id==='brand')return 'Caută soarele ascuns în numele standului. Câte raze i-ai desena?'
  return point.clue
}
function Invite({p,q,point,go,run,busy}:{p:Progress;q:Quest;point:Station;go:(view:View)=>void;run:(a:Action)=>void;busy:boolean}) {
  const offer=p.offer!
  const {zone}=useQuests()
  const cost=point.cost==='Gratuit'?'Gratuit':point.cost.includes('lei')?parseInt(point.cost,10)*offer.size+' lei în total':point.cost
  const arrived=zone===point.zone
  const route='/map?pin='+point.zone+(zone && !arrived?'&from='+zone:'')
  return <section className={v.card}>
    <Cover point={point} tag={offer.accepted?arrived?'Ai ajuns':'Pe drum':'Invitație'}/>
    <div className={v.body}>
      <ProgressLine p={p} q={q}/>
      <div><h2>{q.title}</h2><strong className={v.dest}>{point.name}</strong></div>
      <p>{invitation(point,offer.size)}</p>
      <div className={v.facts}><span><Footprints size={15}/>{arrived?'La destinație':point.walk+' min pe jos'}</span><span>{cost}</span><span>{offer.size===1?'1 persoană':offer.size+' persoane'}</span></div>
      <small><Clock3 size={14}/>{offer.accepted?'Validează':'Răspunde'} până la {clock(offer.expires)}</small>
      {offer.accepted?<details><summary>Unde găsesc codul?</summary><p>{point.hint}</p></details>:
        <div className={v.prize}>La {q.total} din {q.total} · +{q.xp} XP și {coinsFor(q.xp)} de monede</div>}
      {offer.accepted?<>
        {arrived?<button className={v.main} onClick={()=>go('scan')}><ScanLine size={18}/>Validează</button>:
          <Link className={v.main} to={route}><Navigation size={17}/>Vezi traseul</Link>}
        {!arrived && <button className={v.link} onClick={()=>go('scan')}>Am ajuns</button>}
        <button className={v.link} disabled={busy} onClick={()=>run({action:'release',offerId:offer.key})}>Renunță la oprire</button>
      </>:<>
        <button className={v.main} disabled={busy} onClick={()=>run({action:'accept',offerId:offer.key})}>{offer.size>1?'Mergem':'Hai să merg'}<ArrowRight size={18}/></button>
        <button className={v.link} disabled={busy} onClick={()=>run({action:'release',offerId:offer.key})}>Nu acum</button>
      </>}
      <small>Disponibilitate și traseu simulate</small>
    </div>
  </section>
}

export default function Adventures() {
  const {code,room}=useParams()
  const navigate=useNavigate()
  const en=usePrefs().lang==='en'
  const {progress,error,refresh,apply}=usePassport()
  const session=useQuests()
  const [view,setView]=useState<View>('home')
  const [selected,select]=useState<Series>()
  const [notice,setNotice]=useState('')
  const [consent,setConsent]=useState(false)
  const [busy,setBusy]=useState(false)
  const [wins,setWins]=useState<Win[]>([])
  const [gift,setGift]=useState(false)
  const [scanCode,setCode]=useState('')
  const [recheck,setRecheck]=useState(false)
  const qr=(scanCode||code||'').toUpperCase()
  const isStart=activationPattern.test(qr)
  const p=session.enabled ? session.progress??progress : progress??session.progress
  const active=session.enabled && (session.paused || !!session.zone) && !!p?.gate?.active
  const offer=active?p?.offer:null
  const q=byId(offer?.id??'')
  const point=byStation(offer?.station??'')
  const chosen=byId(selected??'')
  useEffect(()=>{if(progress && !session.enabled)syncProgress(progress)},[progress,session.enabled])
  useEffect(()=>{if(offer && !offer.accepted && view==='home' && !room)markRead(offer.key)},[offer?.key,offer?.accepted,view,room])
  useEffect(()=>{if(view==='scan' && !offer?.accepted)setView('home')},[view,offer?.accepted])
  function go(next:View, id?:Series) {
    setView(next);select(id);setCode('');setNotice('')
    if(code||room)navigate('/adventures',{replace:true})
    top()
  }
  function failed(e:unknown) {
    setNotice(e instanceof Error?e.message:'Verifică internetul și încearcă din nou.')
    top()
  }
  async function run(a:Action) {
    if(busy || !p)return
    setBusy(true);setNotice('');setConsent(false);setRecheck(false)
    try {
      const r=await play(a)
      apply(r)
      if(a.action==='scan' && q) {
        const queue:Win[]=[]
        const won=r.awarded.map(byId).filter((item):item is Quest=>!!item)
        let xp=r.xp-won.reduce((sum,item)=>sum+item.xp,0)
        for(const quest of won) {
          const saved=r.stamps.find(item=>item.id===quest.id)
          if(saved)queue.push({quest,fromXp:xp,toXp:xp+quest.xp,earnedAt:saved.earnedAt,station:point?.id})
          xp+=quest.xp
        }
        setWins(queue)
        setGift(p.level<5 && r.level===5 && !!won.length)
        go('result',q.id)
      } else go('home')
    } catch(e) {
      failed(e)
      if(a.action==='scan')setRecheck(true)
      if(session.enabled)void getProgress().then(syncProgress).catch(()=>{})
      refresh()
    }
    finally {setBusy(false)}
  }
  function scan(raw:string) {
    if(activationPattern.test(raw.toUpperCase()) && !active) {setCode(raw);setView('home');setNotice('');top();return}
    if(!offer?.accepted){setNotice('Acesta nu este codul de pornire. Caută ecranul „Activare Quests”.');return}
    void run({action:'scan',code:raw,offerId:offer.key})
  }
  const back=view!=='home'||isStart||!!code||!!room
  const count=p?.gate?.total??0
  return <main className={s.page}>
    <header className={s.title}>
      {back && <button className={s.go} disabled={busy} onClick={()=>go(selected && view==='catalog'?'catalog':'home')} aria-label="Înapoi"><ArrowLeft size={19}/></button>}
      <h1>Quests</h1>
      {active && !session.paused && <button className={v.pause} onClick={()=>pause(!session.paused)}><Pause size={13}/>{session.paused?'Reia':'Pauză'}</button>}
    </header>
    <div className={v.stack}>
    {(notice||session.error||error) && <div role="alert" className={s.message}>{notice||session.error||error}
      {error && <button className={v.link} onClick={refresh}>Reîncearcă</button>}</div>}
    {recheck && <button className={v.link} onClick={()=>void getProgress().then(data=>{apply(data);syncProgress(data);setRecheck(false);go('home')}).catch(failed)}>Verifică progresul salvat</button>}
    {room ? <section className={s.notice}><b>Sesiune demo · {room}</b><p>Intrarea în sesiune nu activează Quests.</p>
      <button className={v.main} disabled={busy||!p} onClick={()=>void run({action:'join',room})}>Intră în sesiune</button></section>
    : isStart && !active && !session.enabled ? <section className={v.card}>
        <Cover tag="Activare Quests"/><div className={v.body}>
          <h2>Gata de aventură?</h2>
          <p>Primești o misiune potrivită pentru tine, într-o zonă mai liberă din NIBIRU.</p>
          <button className={v.main} disabled={busy||!p} onClick={()=>setConsent(true)}>{busy?'Verificăm poziția…':'Cere quest'}<ArrowRight size={18}/></button>
          <button className={v.link} disabled={busy} onClick={()=>go('activation')}>Scanează din nou</button>
        </div></section>
    : view==='activation'?<section className={s.notice}><strong>Scanează QR-ul de pornire</strong><Scanner startOnly busy={busy} onCode={scan}/></section>
    : !active || !p ? session.enabled?<section className={s.notice}><p role="status">Verificăm prezența în NIBIRU…</p>
        <button className={v.link} onClick={()=>void leave().catch(failed)}>Oprește Quests și localizarea</button></section>:<Intro onScan={()=>go('activation')}/>
    : session.paused?<section className={s.notice}><strong>Quests sunt pe pauză</strong><button className={v.main} onClick={()=>pause(false)}>Reia Quests</button>
      <button className={v.link} onClick={()=>void leave().catch(failed)}>Oprește Quests și localizarea</button></section>
    : view==='scan' && point && offer?.accepted?<section className={s.notice}>
        <strong>{point.name}</strong><p>{point.hint}</p><Scanner busy={busy} onCode={scan}/></section>
    : qr && !isStart && offer?.accepted?<section className={s.notice}>
        <strong>{point?.name}</strong><p>Confirmă codul de la această oprire.</p>
        <button className={v.main} disabled={busy} onClick={()=>scan(qr)}>Validează</button></section>
    : view==='history'?<section className={v.body}><h2>Istoricul meu</h2>
        {p.steps.length===0 && <p>Încă nu ai validat nicio oprire.</p>}
        {[...p.steps].reverse().map(step=><div key={step.id+step.step} className={v.record}><strong>{byId(step.id)?.title}</strong>
          <small>{byStation(step.station)?.name} · {completionDate(step.earnedAt,en)}</small></div>)}</section>
    : chosen && (view==='catalog'||view==='result')?<section className={v.card}>
        <Cover tag={view==='catalog'?chosen.tag:done(p,chosen.id)?'Aventură încheiată':'Etapă validată'} point={byStation(stepsFor(p,chosen.id).at(-1)?.station??'')}/>
        <div className={v.body}>
        <ProgressLine p={p} q={chosen}/><h2>{chosen.title}</h2>
        {view==='catalog'?<><p>{chosen.text}</p><b>{chosen.cost} · {chosen.duration}</b>
          <div className={v.prize}>La final · +{chosen.xp} XP și {coinsFor(chosen.xp)} de monede</div></>
        :<><p>{done(p,chosen.id)?'Ai primit recompensa în Pașaport.':'Progresul tău este salvat. Continuăm la următoarea invitație.'}</p>
          {currentPlan()?<Link className={v.main} to="/plan">Înapoi la plan</Link>:<Link className={v.main} to="/pasaport" state={{fromQuests:true}}>Pașaportul meu</Link>}</>}
        {chosen.id==='summer' && stepsFor(p,'summer').length>0 && <div style={accent(chosen)}><Collage count={stepsFor(p,'summer').length} scope={stepsFor(p,'summer')[0].earnedAt}/></div>}
        </div></section>
    : view==='catalog'?<Catalog p={p} show={id=>go('catalog',id)}/>
    : offer && point && q?<Invite p={p} q={q} point={point} go={go} run={run} busy={busy}/>
    : <section className={v.card}><Cover tag={count+' / 5 azi'}/><div className={v.body}>
        <h2>{count>=5?'Ai primit toate invitațiile de azi':'Te anunțăm când apare o misiune potrivită'}</h2>
        <p>{count>=5?'Revino mâine la un ecran de pornire.':'Primești invitații în zone aglomerate sau după o oră de explorare în zone liniștite, cât timp aplicația e deschisă.'}</p>
        <button className={v.main} onClick={()=>go('catalog')}>Toate aventurile<ArrowRight size={18}/></button></div></section>}
    {active && !room && !session.paused && view==='home' && <>
      {offer && <button className={v.row} onClick={()=>go('catalog')}>Toate aventurile<ChevronRight size={17}/></button>}
      <button className={v.row} onClick={()=>go('history')}>Istoricul meu<ChevronRight size={17}/></button>
      <button className={v.link} onClick={()=>{go('home');void leave().catch(failed)}}>Oprește Quests și localizarea</button>
    </>}
    {p?.room && !room && <button className={v.link} disabled={busy} onClick={()=>void run({action:'leave'})}>Ieși din sesiunea demo</button>}
    </div>
    {consent && <Consent cancel={()=>setConsent(false)} allow={()=>void run({action:'activate',code:qr})}/>}
    {gift && !wins.length && <Milestone apply={data=>{apply(data);syncProgress(data)}} onClose={()=>setGift(false)}/>}
    {wins[0] && <Celebration win={wins[0]} hasNext={wins.length>1||gift} onNext={()=>{setWins(w=>w.slice(1));top()}}/>}
  </main>
}
