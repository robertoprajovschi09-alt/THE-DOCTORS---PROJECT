import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ArrowLeft, ArrowRight, BellRing, Check, ChevronRight, Clock3, Footprints, Landmark, MapPin, Music2, Pause, Play, QrCode, RotateCcw, Volleyball, Camera, X } from 'lucide-react'
import { PEOPLE } from '../../demo/people'
import { byId } from '../../adventures/quests'
import { Scanner } from '../../adventures/Scanner'
import { readAnswers } from '../../demo/session'
import Code from '../Code'
import { OccupancyMap, OperatorHeader } from '../Presentation'
import host from '../Presentation.module.css'
import { Decisions } from './Decisions'
import { journal, type Entry } from './journal'
import { CrowdMap } from './CrowdMap'
import { replayClock, duration } from '../../ui/romaniaTime'
import { RomaniaClock } from '../../ui/RomaniaClock'
import { counts, excess, format, matchedInterest, minute, origins, partyFor, people, percent, places, profileStops, simulate, snapshot, stations, walk, zoneName, type Scenario, type Trip, type Frame, type DispatchPick } from './model'
import s from './Crowd.module.css'

const profiles=()=>PEOPLE.map(p=>({...p,answers:readAnswers(p)}))
const title=(t:Trip)=>byId(t.station.quest)!.title
const rewardCode=(station:string)=>'H10-'+station.toUpperCase()
const startCode=(id:string)=>'H10-START-'+id.toUpperCase()
const visitPath=(id:string,sim:Scenario)=>'/operator?demo=10000&start='+encodeURIComponent(id)+
  (sim.offers.some(o=>o.method)?'&stops='+sim.featured.map(t=>t.station.id).join(','):'')
const icons={summer:Camera,secret:Landmark,beat:Volleyball}
function usePlayback(end:number,speed=30){
  const [start,setStart]=useState(Date.now)
  const [started,setStarted]=useState(false)
  const clock=useMemo(()=>replayClock(start),[start])
  const [time,setTime]=useState(0)
  const [run,setRun]=useState(false)
  const playing=run&&time<end
  useEffect(()=>{
    if(!playing)return
    let last=performance.now()
    const id=setInterval(()=>{
      const now=performance.now()
      const delta=Math.min(250,now-last)*speed/1000
      last=now
      setTime(t=>Math.min(end,t+delta))
    },60)
    return ()=>clearInterval(id)
  },[playing,end,speed])
  function seek(t:number){setRun(false);setTime(Math.max(0,Math.min(end,t)))}
  function reset(){setStarted(false);setStart(Date.now());seek(0)}
  function toggle(){
    if(time>=end || (!started && time===0)){setStart(Date.now());setTime(0)}
    setStarted(true)
    setRun(!playing)
  }
  return {time,playing,seek,toggle,reset,clock}
}

function TripInfo({trip,time,frame,clock}:{trip:Trip;time:number;frame:Frame;clock:(seconds:number)=>string}){
  const party=partyFor(trip)
  const arrived=time>=trip.arrival
  const reason=trip.profile&&matchedInterest(trip.profile,trip.station)
  const delay=trip.arrival-trip.depart-trip.freeTime
  return <>
    <div className={s.quest}>
      <span>{title(trip)} · {trip.station.cost}</span>
      <h2>{trip.station.name}</h2>
      <p>{trip.station.clue}</p>
      {trip.profile && <small>Din pașaport · {reason??title(trip)} · {trip.size===1?'solo':trip.size+' persoane'}</small>}
    </div>
    <div className={s.eta}>
      <div><Footprints size={18}/><strong>{arrived?'Ai ajuns':minute(trip.arrival-Math.max(time,trip.depart))+' min'}</strong></div>
      <div>{trip.distance} m · {percent(frame.present[trip.station.zone])} la destinație</div>
    </div>
    <p className={s.explain}>{arrived?'Sosire':'Sosire estimată'} la {clock(trip.arrival)} · {duration(trip.freeTime)} de mers{delay>0?' + '+duration(delay)+' din trafic':''}.</p>
    {party&&<div className={s.party}>
      <Music2 size={20}/><div><b>{party.name} · {party.load}%</b><p>{party.style} · Pe drum, opțional</p></div>
    </div>}
  </>
}

function Visitors({sim,time,frame,choose,clock}:{sim:Scenario;time:number;frame:Frame;choose:(i:number)=>void;clock:(seconds:number)=>string}){
  return <>
    {sim.featured.map((trip,i)=>{
      const {from,profile,station}=trip
      const Icon=icons[station.quest as keyof typeof icons]??MapPin
      const reached=time>=trip.arrival
      return <button className={s.profile} key={from} onClick={()=>choose(i)} aria-label={'Vezi traseul pentru '+profile!.name}>
        <span className={s.name}><i>{i+1}</i>{profile!.name}<ChevronRight size={18}/></span>
        <span className={s.load}>{zoneName(from)} <b>{percent(frame.present[from])}</b> {frame.present[from]!==counts[from]&&<small>din {percent(counts[from])}</small>}</span>
        <span className={s.route}><Icon size={16}/> {title(trip)} · {station.name}</span>
        <span className={s.triplink}>{reached?<><Check size={14}/> Sosire la {clock(trip.arrival)}</>:<><Clock3 size={14}/>{clock(trip.arrival)} · {minute(trip.arrival-Math.max(time,trip.depart))} min</>}<b>Vezi traseul <ArrowRight size={14}/></b></span>
      </button>
    })}
  </>
}

function Screens({sim,id,setId,close}:{sim:Scenario;id:string;setId:(id:string)=>void;close:()=>void}){
  const [mode,setMode]=useState('start')
  const [error,setError]=useState('')
  const navigate=useNavigate()
  const local=['localhost','127.0.0.1','[::1]',''].includes(window.location.hostname)
  const link='#'+visitPath(id,sim)
  const options=stations.filter(st=>st.zone===id)
  const chosen=options.find(st=>st.id===mode)
  const value=chosen?rewardCode(chosen.id):local?startCode(id):new URL(link,location.href).href
  const person=sim.featured.find(t=>t.from===id)?.profile
  if(mode==='reader')return <section className={s.screens}>
    <div className={s.heading}><h2>Activare demo</h2><button aria-label="Înapoi la ecrane" onClick={()=>setMode('start')}><X size={20}/></button></div>
    <p>Scanează un QR de activare sau introdu codul afișat pe ecranul zonei.</p>
    <Scanner busy={false} onCode={code=>{
      const place=places.find(z=>startCode(z.id)===code.toUpperCase())
      if(!place)return setError('Folosește un cod de activare din simulare.')
      navigate(visitPath(place.id,sim))
    }}/>
    {error&&<p role="alert">{error}</p>}
  </section>
  return <section className={s.screens}>
    <div className={s.heading}><h2>Ecrane QR</h2><button aria-label="Închide ecranele" onClick={close}><X size={20}/></button></div>
    <p>{places.length} activări · {stations.length} opriri</p>
    <select value={id} onChange={e=>{setId(e.target.value);setMode('start')}} aria-label="Zonă cu ecrane">
      {places.map(z=><option key={z.id} value={z.id}>{z.name}</option>)}
    </select>
    <div className={s.pills}>
      <button aria-pressed={!chosen} onClick={()=>setMode('start')}>Activare</button>
      {options.map(st=><button key={st.id} aria-pressed={mode===st.id} onClick={()=>setMode(st.id)}>{st.name.split(' · ').at(-1)}</button>)}
    </div>
    <div className={s.code}><Code href={value} label={zoneName(id)}/></div>
    <b>{chosen?value:<>{person?.name??'Vizitator demo'}{local&&<small> · {startCode(id)}</small>}</>}</b>
    <p>{chosen?'Scanează în traseul demo pentru a confirma oprirea. Fără XP real.':local?'Cod local · Confirmă doar zona scanată.':'Scanează pentru invitație. Se confirmă doar zona scanată.'}</p>
    {!chosen&&<div className={s.preview}>
      <a href={link} target="_blank" rel="noreferrer">Deschide pe acest dispozitiv <ArrowRight size={16}/></a>
      {local&&<button onClick={()=>{setMode('reader');setError('')}}><QrCode size={16}/> Citește un QR de activare</button>}
    </div>}
  </section>
}

function Visitor({sim,from}:{sim:Scenario;from:string}){
  const trip=useMemo(()=>{
    const story=sim.featured.find(t=>t.from===from)
    if(story)return story
    const station=sim.offers.find(o=>o.from===from&&o.station.cost==='Gratuit')!.station
    return {from,station,size:1,sent:0,depart:0,index:0,...walk(from,station.zone,counts)}
  },[sim,from])
  const single=useMemo(()=>({...sim,featured:[trip]}),[sim,trip])
  const p=usePlayback(trip.arrival,18)
  const [qrZone,setQrZone]=useState('')
  const [state,setState]=useState<'invite'|'route'|'arrived'|'declined'>('invite')
  const [error,setError]=useState('')
  const time=state==='arrived'?trip.arrival:p.time
  const frame=snapshot(sim,time)
  if(qrZone)return <div className={s.mobile}>
    <div className={s.heading}><b>Puncte QR</b><small>Demo · <RomaniaClock/></small></div>
    <p>{places.length} ecrane de pornire · {stations.length} opriri de quest</p>
    <div className={s.phoneMap}>
      <CrowdMap sim={single} frame={frame} time={time} selection={0} qr mobile zone={setQrZone} highlighted={qrZone}/>
    </div>
    <h2>{zoneName(qrZone)}</h2>
    <div className={s.qrList} role="status">
      <strong><QrCode size={18}/> QR start</strong>
      <p>Scanează ecranul cu camera telefonului pentru invitația demo.</p>
      <strong><QrCode size={18}/> QR quest</strong>
      {stations.filter(st=>st.zone===qrZone).map(st=><p key={st.id}>{byId(st.quest)?.title} · {st.name}</p>)}
    </div>
    <button className={s.pink} onClick={()=>setQrZone('')}><ArrowLeft size={17}/>{state==='route'?'Înapoi la traseu':'Înapoi la invitație'}</button>
  </div>
  return <div className={s.mobile} data-route={state==='route'}>
    <div className={s.heading}><b>{trip.profile?.name??'Vizitator demo'}</b><small>Demo · <RomaniaClock/></small></div>
    <div className={s.lastZone}>
      <p>Ultima zonă QR · {state==='arrived'?zoneName(trip.station.zone):zoneName(from)}</p>
      {(state==='route'||state==='invite')&&<button onClick={()=>setQrZone(state==='route'?trip.station.zone:from)}><QrCode size={14}/> Puncte QR</button>}
    </div>
    {state==='arrived'?<h2>Oprire confirmată ✓</h2>:state==='declined'?<h2>Invitație refuzată</h2>:<>
      {state==='invite'?<div className={s.notice}><BellRing size={18}/> Ai primit un quest</div>:<div className={s.phoneMap}>
        <CrowdMap sim={single} frame={frame} time={time} selection={0} mobile/>
      </div>}
      <TripInfo clock={p.clock} trip={trip} time={time} frame={frame}/>
      {state==='invite'?<>
        <button className={s.pink} onClick={()=>{setState('route');p.toggle()}}>Acceptă și vezi traseul <ArrowRight size={17}/></button>
        <button onClick={()=>setState('declined')}>Nu acum</button>
      </>:<>
        <p>Mișcare simulată · Confirmă la {zoneName(trip.station.zone)} cu QR-ul de quest.</p>
        <Scanner busy={false} onCode={code=>{
          if(code.toUpperCase()!==rewardCode(trip.station.id))return setError('Codul nu corespunde opririi tale.')
          setError('');p.seek(trip.arrival);setState('arrived')
        }}/>
        {error&&<p role="alert">{error}</p>}
      </>}
    </>}
    {(state==='declined'||state==='arrived')&&<button onClick={()=>{p.reset();setState('invite')}}>Reia demonstrația</button>}
    <a className={s.back} href="#/operator?demo=10000">Înapoi la simulare</a>
  </div>
}

export default function Crowd({start}:{start:string|null}){
  const [params]=useSearchParams()
  const stops=params.get('stops')
  const sim=useMemo(()=>{
    const ids=stops?.split(',')??[]
    const valid=ids.length===origins.length && new Set(ids).size===ids.length && ids.every(id=>profileStops.includes(id))
    return simulate(profiles(),valid?ids.map(stationId=>({stationId,source:'local'})):[])
  },[stops])
  if(start && places.some(z=>z.id===start))return <Visitor key={start+stops} from={start} sim={sim}/>
  return <Rehearsal initial={sim}/>
}

function Rehearsal({initial}:{initial:Scenario}){
  const [sim,setSim]=useState(initial)
  const [busy,setBusy]=useState(false)
  const [status,setStatus]=useState('Local')
  const log=useMemo(()=>journal(sim),[sim])
  const [entry,inspect]=useState<Entry>()
  const [runId,setRunId]=useState(0)
  const [speed,setSpeed]=useState(30)
  const p=usePlayback(sim.end,speed)
  const [selection,select]=useState(-1)
  const [qr,setQR]=useState('')
  const [zone,setZone]=useState('')
  const frame=snapshot(sim,p.time)
  const trip=sim.featured[selection]
  const done=p.time>=sim.end
  const label=done?'Reia simularea':p.playing?'Pauză':p.time?'Continuă':'Pornește simularea'
  const view=(i:number)=>{inspect(undefined);select(i);setQR('');setZone('')}
  const showQR=(id:string)=>{inspect(undefined);p.seek(p.time);setQR(id);setZone('');select(-1)}
  async function analyze(){
    if(p.time!==0||p.playing||busy)return
    setBusy(true)
    try{
      const response=await fetch('/api/quests/dispatch/demo',{method:'POST',
        headers:{'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(11500)})
      if(!response.ok)throw Error()
      const answer:{picks:DispatchPick[];hold?:boolean;reason?:string}=await response.json()
      if(answer.hold){setStatus('n8n în așteptare · demo local');setSim(initial)}
      else if(answer.picks?.length===3){
        const next=simulate(PEOPLE,answer.picks)
        const methods=next.offers.slice(0,3).map(o=>o.method)
        const n=methods.filter(m=>m==='n8n-ai').length
        setStatus(methods.includes('workers-ai')?'Workers AI':n?'n8n · '+n+'/3 AI':'n8n · local')
        setSim(next)
      }else{
        setSim(initial)
        setStatus(answer.reason==='LIMIT'?'Limită · local':'Fără AI · local')
      }
    }catch{setStatus('Fără AI · local');setSim(initial)}
    finally{view(-1);setBusy(false);setRunId(n=>n+1)}
  }
  const moved=frame.arrived+frame.transit
  const destinationCount=new Set(sim.trips.filter(t=>t.depart<=p.time).map(t=>t.station.zone)).size
  const reserved=Object.values(frame.reserved).reduce((sum,n)=>sum+n,0)
  return <>
    <OperatorHeader
      summary={<>Demo · {format(people)} participanți · {frame.transit} pe traseu · {frame.arrived} sosiri</>}
      counts={[format(sim.offers.length),format(frame.sent),format(reserved)]}
    />
    <div className={host.grid}>
      <OccupancyMap>
          <CrowdMap sim={sim} time={p.time} frame={frame} selection={selection} selected={entry} qr={!!qr} onSelect={view}
           zone={id=>{if(qr&&id!=='stage')showQR(id);else {inspect(undefined);setZone(z=>z===id?'':id)}}}/>
          <div className={s.toolbar}>
            {trip?<button onClick={()=>view(-1)}><ArrowLeft size={16}/> Toată harta</button>:
              <Link to="/operator"><ArrowLeft size={16}/> Închide simularea</Link>}
            <button onClick={()=>qr?view(-1):showQR(trip?.from??'south')}><QrCode size={16}/>{qr?'Vezi fluxul':'Ecrane QR'}</button>
          </div>
          {entry?.offer&&<div className={s.popover+' '+s.inspected} role="status">
            <div><b>{entry.title} · {p.clock(entry.at)}</b>
              <p>{entry.kind==='declined'?'Rămâne la '+zoneName(entry.offer.from):zoneName(entry.offer.from)+' → '+entry.offer.station.name}</p>
            </div>
            <button onClick={()=>inspect(undefined)} aria-label="Închide selecția"><X size={18}/></button>
          </div>}
          {!entry?.offer&&!zone&&!qr&&!trip&&<div className={s.key}>
            <span>Pe traseu</span><span>Profil demo</span>
          </div>}
          {zone&&<div className={s.popover} role="status">
            <div><b>{zoneName(zone)} · {format(frame.present[zone])} persoane</b>
            <p>{zone==='stage'?'Concert în desfășurare · 4 sectoare × 1.000 · 0 invitații':
              counts[zone]>500?(counts[zone]-frame.present[zone])+' plecări · '+(frame.present[zone]-500)+' persoane peste țintă':
              frame.reserved[zone]+' locuri rezervate · '+(frame.present[zone]-counts[zone])+' sosiri'}</p></div>
            <button onClick={()=>setZone('')} aria-label="Închide detaliile"><X size={18}/></button>
          </div>}
      </OccupancyMap>
      <aside className={s.panel}>
        {qr?<Screens key={qr} sim={sim} id={qr} setId={setQR} close={()=>view(-1)}/>:
          trip?<section className={s.detail}>
            <div className={s.heading}><button onClick={()=>view(-1)}><ArrowLeft size={17}/> {trip.profile!.name}</button><small>Profil {selection+1} / 3</small></div>
            <p><MapPin size={15}/> {zoneName(trip.from)} · {percent(frame.present[trip.from])}</p>
            <TripInfo clock={p.clock} trip={trip} frame={frame} time={p.time}/>
            <div className={s.actions}>
              <a href={'#'+visitPath(trip.from,sim)} target="_blank" rel="noreferrer"><BellRing size={15}/> Invitație</a>
              <button onClick={()=>showQR(trip.from)}><QrCode size={16}/> QR de start</button>
              <button onClick={()=>view((selection+1)%3)}>Alt profil <ArrowRight size={16}/></button>
            </div>
          </section>:<Decisions tools={<div className={s.analyze}>
            <span role="status">{busy?'Analiză…':status}</span>
            {p.time===0&&!p.playing&&<button onClick={analyze} disabled={busy} title="Analizează cele trei profiluri demo">Cere AI</button>}
          </div>} clock={p.clock} key={runId} log={log} selected={entry} inspect={e=>{inspect(e);setZone('')}} sim={sim} time={p.time} seek={p.seek} choose={view}>
            <Visitors clock={p.clock} sim={sim} time={p.time} frame={frame} choose={view}/>
          </Decisions>}
        {!qr&&<div className={s.playback}>
          <div className={s.summary}>
            <strong>{moved} / {excess} plecări</strong>
            <span>{done?'3 zone la 50% · '+destinationCount+' destinații':format(frame.invited)+' invitați · Țintă 50%'}</span>
          </div>
          <div className={s.controls}>
            <button className={s.pink} disabled={busy} onClick={()=>{inspect(undefined);if(done)setRunId(n=>n+1);p.toggle()}}>{p.playing?<Pause size={17}/>:<Play size={17} fill="currentColor"/>}{label}</button>
            <input disabled={busy} aria-label="Timp simulat" type="range" min="0" max={sim.end} aria-valuetext={p.clock(p.time)} value={Math.floor(p.time)} onChange={e=>{inspect(undefined);p.seek(+e.target.value)}}/>
            <b title="Ora simulată în România">{p.clock(p.time)} <button className={s.speed} aria-label={'Viteză simulare ×'+speed}
              title="Schimbă viteza" onClick={()=>setSpeed(speed===30?1:speed===1?5:30)}>×{speed}</button></b>
            <button disabled={busy} aria-label="Resetează simularea" title="Resetează" onClick={()=>{p.reset();setSpeed(30);setRunId(n=>n+1);view(-1)}}><RotateCcw size={17}/></button>
          </div>
        </div>}
      </aside>
    </div>
  </>
}
