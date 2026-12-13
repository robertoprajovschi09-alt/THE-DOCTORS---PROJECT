import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, ChevronDown, MapPin, X } from 'lucide-react'
import { byStation, ZONES } from '../adventures/quests'
import { play, syncProgress, useQuests } from '../adventures/session'
import { protectedAreas, selectionLabel } from '../adventures/venue'
import type { DemoPerson } from '../demo/people'
import { getProgress } from '../passport/progress'
import type { Action } from '../passport/types'
import { romaniaTime } from '../ui/romaniaTime'
import { PLACES } from './directory'
import { FestivalMap } from './FestivalMap'
import s from './Map.module.css'

const stops=PLACES.filter(p=>ZONES.some(z=>z.id===p.id))

export function DemoMap({person}:{person:DemoPerson}) {
  const {progress:p,paused,error}=useQuests()
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState('')
  const [now,setNow]=useState(Date.now)
  const gate=p?.gate
  const here=gate?.zone
  const zone=p?.zones.find(z=>z.id===here)
  const offer=p?.offer
  const point=byStation(offer?.station??'')
  const active=!!gate?.active && !!zone
  const protectedZone=!!here && protectedAreas.includes(here)
  const blocked=protectedZone || !zone?.open
  const cooling=!!gate?.nextRequest && now<gate.nextRequest
  const remaining=Math.ceil(((gate?.crowdAt??now+15000)-now)/1000)
  const limited=(gate?.total??0)>=5
  useEffect(()=>{
    let live=true
    void getProgress().then(progress=>{if(live)syncProgress(progress)})
      .catch(e=>{if(live)setNotice(e.message)})
    const timer=setInterval(()=>setNow(Date.now()),1000)
    return ()=>{live=false;clearInterval(timer)}
  },[])
  async function run(action:Action) {
    if(busy)return
    setBusy(true);setNotice('')
    try {
      const result=await play(action)
      if(!result.offer && action.action==='request')setNotice(result.message??'')
      setNow(Date.now())
    }catch(e){setNotice(e instanceof Error?e.message:'Reîncearcă mutarea.')}
    finally{setBusy(false)}
  }
  function move(id:string) {
    if(active && id!==here && !paused)void run({action:'demoMove',zone:id})
  }
  const status=busy?'Se verifică zona…':!p?'Verificăm pașaportul…':
    !active?'Scanează codul de pornire și confirmă locația demo.':
    paused?'Invitațiile sunt pe pauză.':
    offer && point?[offer.accepted?'Misiune activă':'Invitație',point.name,selectionLabel(offer.selection)].filter(Boolean).join(' · '):
    limited?'Ai primit cele 5 invitații de azi.':
    protectedZone?'Concert în desfășurare. Aici nu primești invitații.':
    !zone.open?'Zonă închisă. Alege alt punct.':
    cooling?'Pauză până la '+romaniaTime(gate.nextRequest!)+'. Poți avansa doar în demo.':
    !gate.total?'Cere prima misiune pentru a porni invitațiile automate.':
    zone.occupancy<=50?'Zonă liberă. Fără redistribuire. Explorare după o oră liniștită.':
    remaining>0?'Zonă aglomerată. Verificăm în '+remaining+' s dacă există o misiune potrivită.':
    p.message||'Verificăm locurile pentru grupul tău…'
  return <main className={s.map} data-gps="true">
    <FestivalMap places={stops} filtering hidden={false} onClear={()=>{}} onSelect={place=>move(place.id)}
      gps={{here,zones:p?.zones??[],busy:busy||!active||paused}}/>
    <header className={s.gpsHead}>
      <span><MapPin size={16}/>GPS demo</span>
      <Link to="/demo">{person.name}</Link>
      <Link to="/map" aria-label="Închide GPS demo"><X size={20}/></Link>
    </header>
    <section className={s.gpsBox} aria-label="Poziție simulată">
      <small>{gate?.scenario?'Operator · 10.000 de vizitatori':p?.room?'Sesiunea '+p.room:'Ocupare pe zone'} · {gate?.total??0}/5 invitații</small>
      {active ? <label>
        <span>Atinge o zonă pe hartă sau alege din listă</span>
        <select aria-label="Mută profilul în zonă" value={here} disabled={busy||paused} onChange={e=>move(e.target.value)}>
          {p?.zones.map(z=><option key={z.id} value={z.id}>{z.name} · {z.occupancy}%{!z.open?' · închis':''}</option>)}
        </select><ChevronDown size={18}/>
      </label>:<h2>Activează Quests</h2>}
      <p role="status">{offer?status:notice||error||status}</p>
      {!p && notice?<button onClick={()=>window.location.reload()}>Reîncearcă</button>
        :!active && p?<Link to="/afise?start=south">Deschide QR de pornire <ArrowRight size={16}/></Link>
        :paused||offer?<Link to="/adventures">{paused?'Reia din Quests':offer?.accepted?'Continuă misiunea':'Vezi invitația'} <ArrowRight size={16}/></Link>
        :active && !limited && !blocked && (cooling?
          <button disabled={busy} onClick={()=>void run({action:'demoMove',zone:zone.id,skipRest:true})}>Sari peste pauză · Demo</button>
          :<button disabled={busy} onClick={()=>void run({action:'request'})}>Cere quest <ArrowRight size={16}/></button>)}
    </section>
  </main>
}
