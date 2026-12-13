import { romaniaTime as clock } from '../ui/romaniaTime'
import { useEffect, useState, type CSSProperties } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ArrowLeft, ArrowRight, ChevronRight, Clock3, Footprints, MapPin, Navigation, Pause, RotateCcw } from 'lucide-react'
import { useQuestProfile } from '../passport/context'
import { getProgress, usePassport } from '../passport/progress'
import { coinsFor, LEVELS, levelsCrossed, QUEST_XP } from '../passport/rules'
import type { Action, Progress, Series } from '../passport/types'
import { currentPlan } from '../planner/storage'
import { usePrefs } from '../ui/prefs'
import { IcCheck } from '../ui/icons'
import { QUESTS, byId, byStation, completionDate, type Quest, type Win, type Station } from './quests'
import { activeDemo } from '../demo/session'
import { activationPattern, screens, screenLabel, selectionLabel } from './venue'
import { leave, pause, markRead, play, useQuests, syncProgress } from './session'
import { Celebration } from './Celebration'
import { lastCheckpoint, scanFeedback, type Checkpoint } from './scanFeedback'
import { PreloadAward } from './AwardScene'
import { LevelButton, LevelMap } from './LevelMap'
import { Milestone } from './Milestone'
import { Arrival, QuestSteps } from './QuestSteps'
import { Scanner } from './Scanner'
import { Collage } from './Collage'
import { QuestArt } from './QuestArt'
import { Planet } from './Planet'
import s from './Adventures.module.css'
import v from './Journey.module.css'

const accent=(q:Quest)=>({'--c':'var(--'+q.color+')'}) as CSSProperties
const stepsFor=(p:Progress,id:Series)=>p.steps.filter(step=>step.id===id)
const done=(p:Progress,id:Series)=>p.stamps.some(row=>row.id===id)
type View = 'home'|'activation'|'catalog'|'history'|'result'
const top=()=>window.scrollTo(0,0)

function Cover({point,tag,muted=false}:{point?:Station;tag:string;muted?:boolean}) {
  const img=point?.id==='museum'?'muzeu':point?.zone==='stage'?'arena':point?.quest==='beat' || point?.id==='wheel'?'parc':'promenada'
  return <div className={v.cover}>
    <img src={'/media/loc-'+img+'.webp'} alt="" />
    <span>{tag}</span><div><Planet size={78} muted={muted}/></div>
  </div>
}

function Intro({onScan,busy}:{onScan:(code:string)=>void;busy:boolean}) {
  const [guide,setGuide]=useState(false)
  return <section className={v.card}>
    <Cover muted tag="Activare Quests"/>
    <div className={v.body}>
      <h2>Începe aventura în NIBIRU</h2>
      <p>Scanează codul de pornire de pe un ecran NIBIRU. Confirmă locația demo, apoi apasă „Cere quest”.</p>
      <Scanner startOnly busy={busy} onCode={onScan}/>
      <button className={v.link} aria-expanded={guide} onClick={()=>setGuide(!guide)}>
        <MapPin size={17}/>Unde găsesc un ecran?</button>
      {guide && screens.map(id=><Link className={v.row} to={'/map?qr=start&pin='+id} key={id}>{screenLabel(id)}<ChevronRight size={18}/></Link>)}
    </div>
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
  if(done(p,q.id) && n<q.total) return <div className={v.progress}><div><i data-done="true"/></div><b>Finalizată · Demo</b></div>
  return <div className={v.progress}><div>{Array.from({length:q.total},(_,i)=><i key={i} data-done={i<n}/>)}</div>
    <b>{done(p,q.id)?q.total:n} din {q.total}</b></div>
}
function invitation(point:Station, size:number) {
  if(point.id==='museum')return size>1?'Descifrați împreună ghicitoarea și fotografiați o planetă la muzeu. La final, scanați codul de la intrare.':'Rezolvă ghicitoarea, fotografiază o planetă și scanează codul de la intrare.'
  if(point.id==='wheel')return 'Rezolvă ghicitoarea de la roată și scanează afișul de la intrare. Nu ai nevoie de bilet.'
  if(point.id==='planet')return 'Găsește globul de pe Promenada Sud, fotografiază-l și scanează afișul de lângă el.'
  if(point.id==='sunset')return 'Fotografiază apusul sau rama de la malul mării, apoi scanează codul de la Sunset Spot.'
  if(point.id==='neon')return 'Fotografiază tunelul de neon, apoi scanează codul de la intrare.'
  if(point.id==='basket' && size>1)return 'Cine înscrie primul trei coșuri? Puteți alege și proba adaptată.'
  if(point.id==='brand')return 'Rezolvă ghicitoarea de pe firma SOLIA și scanează codul de lângă siglă. Nu trebuie să cumperi nimic.'
  return point.clue
}
function Invite({p,q,point,onScan,run,busy,code}:{p:Progress;q:Quest;point:Station;onScan:(code:string)=>void;run:(a:Action)=>Promise<void>;busy:boolean;code?:string}) {
  const offer=p.offer!
  const {zone}=useQuests()
  const cost=point.cost==='Gratuit'?'Gratuit':point.cost.includes('lei')?parseInt(point.cost,10)*offer.size+' lei în total':point.cost
  const arrived=zone===point.zone
  const route='/map?qr=quest&pin='+point.zone+(zone && !arrived?'&from='+zone:'')
  return <section className={v.card}>
    {!offer.accepted && <Cover point={point} tag="Invitație"/>}
    <div className={v.body}>
      {!offer.accepted && <ProgressLine p={p} q={q}/>}
      <div className={v.heading}>
        <div><h2>{q.title}</h2><strong className={v.dest}>{point.name}</strong></div>
        {offer.accepted && <Link className={v.route} to={route}><Navigation size={17}/>Traseu</Link>}
      </div>
      {offer.selection && <div className={v.reason}>
        <b>{selectionLabel(offer.selection)}</b>
        <span>{offer.matched?'În preferințele tale · ':''}{offer.originLoad}% la plecare → {offer.destinationLoad}% la destinație</span>
      </div>}
      {(!offer.accepted || point.quest==='beat' || point.quest==='worlds') && <p>{invitation(point,offer.size)}</p>}
      {!offer.accepted && <div className={v.facts}><span><Footprints size={15}/>{arrived?'La destinație':point.walk+' min pe jos'}</span><span>{cost}</span><span>{offer.size===1?'1 persoană':offer.size+' persoane'}</span></div>}
      <small><Clock3 size={15}/>{offer.accepted?'Validează':'Răspunde'} până la {clock(offer.expires)}</small>
      {offer.accepted?<>
        <QuestSteps key={offer.key} offer={offer} point={point} busy={busy} run={run} onScan={onScan} code={code}/>
        <button className={v.link} disabled={busy} onClick={()=>run({action:'release',offerId:offer.key})}>Renunță la oprire</button>
      </>:<>
        <div className={v.prize}>La finalul aventurii · +{q.xp} XP și {coinsFor(q.xp)} de monede</div>
        <button className={v.main} disabled={busy} onClick={()=>run({action:'accept',offerId:offer.key})}>{offer.size>1?'Mergem':'Hai să merg'}<ArrowRight size={18}/></button>
        <button className={v.link} disabled={busy} onClick={()=>run({action:'release',offerId:offer.key})}>Nu acum</button>
      </>}
      {!offer.accepted && <small>Disponibilitate și traseu simulate</small>}
    </div>
  </section>
}

export default function Adventures() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const params = new URLSearchParams(search)
  const demo = pathname === '/adventures'
  const preview = demo && byId(params.get('celebrate') ?? '')
  const map = params.has('levels')
  const n = Number(params.get(map ? 'levels' : 'levelup'))
  if (demo && Number.isInteger(n) && n >= (map ? 1 : 2) && n <= LEVELS.length) {
    const xp = LEVELS[n-1].xp + (n===3 ? 50 : 0)
    const close = () => navigate('/adventures', {replace:true})
    if (map) return <LevelMap key={n} preview xp={xp} onClose={close}/>
    return <Milestone key={n} preview fromXp={LEVELS[n-2].xp} toXp={xp} onClose={close}/>
  }
  return preview ? <AwardDemo key={preview.id} quest={preview} step={params.get('step')==='1'}/> : <Journey/>
}

// Use the same screens and XP thresholds without entering the QR or reward flow.
function AwardDemo({ quest, step }: { quest: Quest; step: boolean }) {
  const navigate = useNavigate()
  const [earnedAt] = useState(() => new Date().toISOString())
  const [showLevel, setShowLevel] = useState(false)
  const fromXp = 100
  const toXp = fromXp + quest.xp
  const advance = levelsCrossed(fromXp, toXp).length > 0
  const close = () => navigate('/adventures', {replace:true})
  if (step && quest.id==='secret') {
    return <Celebration preview win={{quest, station:'museum', completed:1, earnedAt}} onNext={close}/>
  }
  if (showLevel) return <Milestone preview fromXp={fromXp} toXp={toXp} onClose={close}/>
  return <Celebration preview win={{quest, earnedAt, fromXp, toXp}} hasNext={advance} advance={advance}
    onNext={advance ? () => setShowLevel(true) : close}/>
}

function Journey() {
  const {code,room}=useParams()
  const navigate=useNavigate()
  const en=usePrefs().lang==='en'
  const {progress,error,refresh,apply}=usePassport()
  const session=useQuests()
  const [view,setView]=useState<View>('home')
  const [selected,select]=useState<Series>()
  const [notice,setNotice]=useState('')
  const [busy,setBusy]=useState(false)
  const [wins,setWins]=useState<Win[]>([])
  const [checkpoint,setCheckpoint]=useState<Checkpoint>()
  const [advance,setAdvance]=useState<{fromXp:number;toXp:number}>()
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
  const replayStep=p && chosen && lastCheckpoint(p,chosen)
  useEffect(()=>{if(progress && !isStart)syncProgress(progress)},[progress,isStart])
  useEffect(()=>{if(offer && !offer.accepted && view==='home' && !room)markRead(offer.key)},[offer?.key,offer?.accepted,view,room])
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
    setBusy(true);setNotice('');setRecheck(false)
    try {
      const r=await play(a)
      apply(r)
      if(a.action==='proof'){
        top()
      } else if(a.action==='request' && !r.offer){
        setNotice(r.message||'Nu avem încă o misiune potrivită. Încearcă din nou.')
      } else if(a.action==='scan' && q) {
        const {wins:queue,checkpoint:step}=scanFeedback(p,r,q,point?.id)
        setCheckpoint(step)
        setWins(queue)
        const fromXp = queue[0]?.fromXp
        if(fromXp !== undefined && levelsCrossed(fromXp,r.xp).length) setAdvance({fromXp,toXp:r.xp})
        go('result',q.id)
      } else {
        if(a.action==='activate' && !p.completed && r.completed && r.xp-p.xp===QUEST_XP.promenada
          && levelsCrossed(p.xp,r.xp).length) setAdvance({fromXp:p.xp,toXp:r.xp})
        go('home')
      }
    } catch(e) {
      if(a.action==='proof'){
        refresh()
        throw e
      }
      failed(e)
      if(a.action==='scan')setRecheck(true)
      if(session.enabled)void getProgress().then(syncProgress).catch(()=>{})
      refresh()
    }
    finally {setBusy(false)}
  }
  function scan(raw:string) {
    if(activationPattern.test(raw.toUpperCase()) && !offer) {setCode(raw);setView('home');setNotice('');top();return}
    if(!offer?.accepted){
      failed(new Error(active ? 'Nu ai o misiune acceptată. Codul de finalizare se scanează după acceptarea invitației.' : 'Acesta nu este codul de pornire. Caută ecranul „Activare Quests”.'))
      return
    }
    void run({action:'scan',code:raw,offerId:offer.key})
  }
  const back=view!=='home'||isStart||!!code||!!room
  const count=p?.gate?.total??0
  const next=p?.gate?.nextRequest
  const cooling=!!next && next>Date.now()
  return <main className={s.page}>
    {offer?.accepted && <PreloadAward/>}
    <header className={s.title}>
      {back && <button className={s.go} disabled={busy} onClick={()=>go(selected && view==='catalog'?'catalog':'home')} aria-label="Înapoi"><ArrowLeft size={19}/></button>}
      <h1>Quests</h1>
      {p && <LevelButton xp={p.xp} className={s.levelButton}>{en?'Level':'Nivel'} {p.level}<ChevronRight size={14}/></LevelButton>}
      {active && !session.paused && <button className={v.pause} disabled={busy} onClick={()=>pause(!session.paused)}><Pause size={13}/>{session.paused?'Reia':'Pauză'}</button>}
    </header>
    <div className={v.stack}>
    {!isStart && (notice||session.error||error) && <div role="alert" className={s.message}>{notice||session.error||error}
      {error && <button className={v.link} onClick={refresh}>Reîncearcă</button>}</div>}
    {recheck && <button className={v.link} onClick={()=>void getProgress().then(data=>{apply(data);syncProgress(data);setRecheck(false);go('home')}).catch(failed)}>Verifică progresul salvat</button>}
    {isStart && <Arrival busy={busy} ready={!!p} error={notice||error} confirm={()=>void run({action:'activate',code:qr})}
      cancel={()=>go('home')} rescan={()=>go('activation')}/>}
    {room ? <section className={s.notice}><b>Sesiune demo · {room}</b><p>Intrarea în sesiune nu activează Quests.</p>
      <button className={v.main} disabled={busy||!p} onClick={()=>void run({action:'join',room})}>Intră în sesiune</button></section>
    : view==='activation'?<section className={s.notice}><strong>Scanează QR-ul de pornire</strong><Scanner startOnly busy={busy} onCode={scan}/></section>
    : !active || !p ? session.enabled?<section className={s.notice}><p role="status">Se încarcă misiunile…</p>
        <button className={v.link} onClick={()=>void leave().catch(failed)}>Oprește Quests</button></section>:<Intro busy={busy} onScan={scan}/>
    : session.paused?<section className={s.notice}><strong>Quests sunt pe pauză</strong><button className={v.main} onClick={()=>pause(false)}>Reia Quests</button>
      <button className={v.link} onClick={()=>void leave().catch(failed)}>Oprește Quests</button></section>
    : view==='history'?<section className={v.body}><h2>Istoricul meu</h2>
        {p.steps.length===0 && <p>Încă nu ai validat nicio oprire.</p>}
        {[...p.steps].reverse().map(step=><div key={step.id+step.step} className={v.record}><strong>{byId(step.id)?.title}</strong>
          <small>{byStation(step.station)?.name} · {completionDate(step.earnedAt,en)} · {clock(Date.parse(step.earnedAt))}</small></div>)}</section>
    : chosen && (view==='catalog'||view==='result')?<section className={v.card}>
        <Cover tag={view==='catalog'?chosen.tag:done(p,chosen.id)?'Misiune finalizată':'Etapă validată'} point={byStation(stepsFor(p,chosen.id).at(-1)?.station??'')}/>
        <div className={v.body}>
        <ProgressLine p={p} q={chosen}/><h2>{chosen.title}</h2>
        {view==='catalog'?<><p>{chosen.text}</p><b>{chosen.cost} · {chosen.duration}</b>
          <div className={v.prize}>La final · +{chosen.xp} XP și {coinsFor(chosen.xp)} de monede</div></>
        :<><p>{done(p,chosen.id)?'Ai primit recompensa în Pașaport.':'Progresul tău este salvat. Continuăm la următoarea invitație.'}</p>
          {currentPlan()?<Link className={v.main} to="/plan">Înapoi la plan</Link>:<Link className={v.main} to="/pasaport" state={{fromQuests:true}}>Pașaportul meu</Link>}</>}
        {replayStep && <button className={v.link} onClick={()=>setCheckpoint(replayStep)}>
          <RotateCcw size={16}/>{en?'Replay step animation':'Reia animația etapei'}
        </button>}
        {chosen.id==='summer' && stepsFor(p,'summer').length>0 && <div style={accent(chosen)}><Collage count={stepsFor(p,'summer').length} scope={stepsFor(p,'summer')[0].earnedAt}/></div>}
        </div></section>
    : view==='catalog'?<Catalog p={p} show={id=>id===offer?.id?go('home'):go('catalog',id)}/>
    : offer && point && q?<Invite p={p} q={q} point={point} onScan={scan} run={run} busy={busy} code={!isStart?qr:undefined}/>
    : <section className={v.card}><Cover tag="Ești în NIBIRU"/><div className={v.body}>
        <strong className={v.location}><MapPin size={16}/>{screenLabel(session.zone)} · Demo</strong>
        <h2>{count>=5?'Ai primit toate invitațiile de azi':cooling?'E timpul pentru o pauză':count?'Mai mergem într-o aventură?':'Prima ta aventură'}</h2>
        <p>{count>=5?'Revino mâine la un ecran de pornire.':cooling?'Poți cere următoarea misiune de la '+clock(next)+'.':'Îți propunem o misiune în funcție de preferințe și de locurile disponibile. Tu alegi dacă mergi.'}</p>
        {count<5 && !cooling && <button className={v.main} disabled={busy} onClick={()=>void run({action:'request'})}>{busy?'Căutăm o misiune…':'Cere quest'}<ArrowRight size={19}/></button>}
      </div></section>}
    {active && !room && !session.paused && view==='home' && <>
      {activeDemo && <Link className={v.row} to="/map?gps=1"><MapPin size={18}/> GPS demo · {activeDemo.name}<ChevronRight size={17}/></Link>}
      <button className={v.row} onClick={()=>go('catalog')}>Toate aventurile<ChevronRight size={17}/></button>
      <button className={v.row} onClick={()=>go('history')}>Istoricul meu<ChevronRight size={17}/></button>
      <button className={v.link} disabled={busy} onClick={()=>{go('home');void leave().catch(failed)}}>Oprește Quests</button>
    </>}
    {p?.room && !room && <button className={v.link} disabled={busy} onClick={()=>void run({action:'leave'})}>Ieși din sesiunea demo</button>}
    </div>
    {checkpoint && <Celebration win={checkpoint} hasNext={wins.length>0} onNext={()=>setCheckpoint(undefined)}/>}
    {advance && p && !checkpoint && !wins.length && <Milestone {...advance} progress={p} apply={data=>{apply(data);syncProgress(data)}} onClose={()=>setAdvance(undefined)}/>}
    {!checkpoint && wins[0] && <Celebration win={wins[0]} hasNext={wins.length>1||!!advance} advance={wins.length===1 && !!advance} onNext={()=>{setWins(w=>w.slice(1));top()}}/>}
  </main>
}
