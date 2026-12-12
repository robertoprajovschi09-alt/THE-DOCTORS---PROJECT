import { useEffect, useState } from 'react'
import { screenLabel, screens } from '../adventures/venue'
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
            <p>Scanează aici, apasă „Cere quest” și permite localizarea.</p>
            {item?<Code href={window.location.origin+'/#/scan/'+item.code} label={screenLabel(id)}/>:<p role="status">Actualizăm codul…</p>}
            {!only && <a className={q.full} href={'/#/afise?start='+id}>Deschide ecranul</a>}
          </div>
        </article>
      })}
    </div>
  </section>
}
