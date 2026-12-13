import { useEffect, useState } from 'react'
import { screenLabel, screens } from '../adventures/venue'
import { byId, byStation, demoFinishCode, STATIONS, QUESTS } from '../adventures/quests'
import { PEOPLE, type DemoPerson } from '../demo/people'
import { coinsFor } from '../passport/rules'
import Code from './Code'
import s from './Operator.module.css'
import q from './QuestScreen.module.css'

type Codes = {codes:{zone:string;code:string}[];expires:number}
export function QuestScreen({only}:{only?:string}) {
  const [data,setData]=useState<Codes>()
  useEffect(()=>{
    let live=true, timer=0
    const refresh=async()=>{
      try {
        const response=await fetch('/api/quests/screens',{cache:'no-store',signal:AbortSignal.timeout(10000)})
        if(!response.ok)throw new Error()
        const next=await response.json() as Codes
        if(!live)return
        setData(next)
        timer=window.setTimeout(refresh,Math.min(90000,Math.max(3000,next.expires-Date.now()+300)))
      }catch{
        if(!live)return
        setData(undefined)
        timer=window.setTimeout(refresh,5000)
      }
    }
    void refresh()
    return ()=>{live=false;clearTimeout(timer)}
  },[])
  return <section className={q.screens} aria-label="Activare Quests">
    <h1>Începe aventura în NIBIRU</h1>
    <div className={s.posters}>
      {screens.filter(id=>!only||id===only).map(id=>{
        const item=data?.codes.find(c=>c.zone===id)
        return <article className={s.poster} key={id}>
          <div className={s.posterTop}><strong>NIBIRU</strong><span>Activare Quests</span></div>
          <div className={s.posterBody}>
            <h2>{screenLabel(id)}</h2>
            <p>Scanează codul, confirmă locația demo și apasă „Cere quest”.</p>
            {item?<Code href={window.location.origin+'/#/scan/'+item.code} label={screenLabel(id)}/>:<p role="status">Actualizăm codul…</p>}
            {only && item && <a className={q.full} href={'/#/scan/'+item.code}>Deschide pe acest dispozitiv</a>}
            {!only && <a className={q.full} href={'/#/afise?start='+id}>Deschide ecranul</a>}
          </div>
        </article>
      })}
    </div>
  </section>
}

// Baseline recommendations from Promenada Sud. The phone's accepted stop wins if traffic changes.
function DemoFinishCard({person}:{person:DemoPerson}) {
  const [stop,setStop]=useState(person.kind==='cuplu'?'sunset':'museum')
  const point=byStation(stop)!
  const quest=byId(point.quest)!
  const code=demoFinishCode(person.id,point)!
  return <article className={s.poster} data-series={quest.title}>
    <div className={s.posterTop}>
      <strong>{person.name}</strong>
      <span className={s.eyebrow}>Demo</span>
    </div>
    <div className={s.posterBody}>
      <h2>{quest.title}</h2>
      <select className={q.stop} aria-label={'Oprirea pentru '+person.name} value={stop} onChange={e=>setStop(e.target.value)}>
        {QUESTS.map(item=>{
          const options=STATIONS.filter(st=>st.quest===item.id && demoFinishCode(person.id,st))
          return options.length>0 && <optgroup key={item.id} label={item.title}>
            {options.map(st=><option key={st.id} value={st.id}>{st.name}</option>)}
          </optgroup>
        })}
      </select>
      <Code href={window.location.origin+'/#/scan/'+code} label={person.name+' · '+point.name}/>
      <span className={s.eyebrow}>Cod manual</span>
      <b>{code}</b>
    </div>
    <div className={s.posterActions}><strong>+{quest.xp} XP</strong><strong>+{coinsFor(quest.xp)} monede</strong></div>
  </article>
}

export function DemoFinishScreens() {
  return <section className={q.finish}>
    <div className={s.postIntro}>
      <div>
        <h1>Finalizare Quests · Demo</h1>
        <p>Acceptă misiunea și rezolvă pașii din Quests. Alege mai jos oprirea din invitație, apoi scanează codul final.</p>
        <p>În demo, o oprire validată încheie misiunea. Recompensa se acordă o singură dată.</p>
      </div>
    </div>
    <div className={s.posters}>
      {PEOPLE.map(person=><DemoFinishCard key={person.id} person={person}/>)}
    </div>
  </section>
}
