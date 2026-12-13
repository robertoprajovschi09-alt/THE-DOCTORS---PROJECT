import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Activity, CheckCheck, ChevronDown, Footprints, MapPinCheck, Music2, Search, Send, Sparkles, Undo2 } from 'lucide-react'
import { byId } from '../../adventures/quests'
import { format, type Scenario } from './model'
import { categories, keywords, normalize, through, type Entry } from './journal'
import s from './Decisions.module.css'
import panel from './Crowd.module.css'

const icons={scan:Activity, protected:Music2, sent:Send, accepted:Footprints, declined:Undo2, arrived:MapPinCheck, target:CheckCheck}
const batch=40
type Props={
  clock:(seconds:number)=>string; log:{live:Entry[];all:Entry[]}; sim:Scenario; time:number; seek:(t:number)=>void
  choose:(i:number)=>void; children:ReactNode; selected?:Entry; inspect:(entry?:Entry)=>void
}

function ActivityRow({clock,entry,sim,time,seek,choose,isolate,selected,inspect}:Omit<Props,'children'|'log'>&{
  entry:Entry; isolate:(id:string)=>void
}){
  const open=entry===selected
  const row=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    // Reveal the expanded reason without scrolling the surrounding map.
    const element=row.current
    const list=element?.parentElement
    if(!open||!element||!list)return
    const bounds=element.getBoundingClientRect(), view=list.getBoundingClientRect()
    if(bounds.bottom>view.bottom || bounds.top<view.top)list.scrollTop+=bounds.top-view.top
  },[open])
  const {kind,at,title,summary,detail,offer,group}=entry
  const Icon=icons[kind]
  const profile=offer?.trip?sim.featured.indexOf(offer.trip):-1
  return <div ref={row} className={s.event} data-kind={kind}>
    <button className={s.line} aria-expanded={open} onClick={()=>{
      if(!open)seek(time)
      inspect(open?undefined:entry)
    }}>
      <span className={s.icon}><Icon size={16} aria-hidden="true"/></span>
      <span className={s.body}><b>{title}</b><span>{summary}</span></span>
      <span className={s.stamp}>{clock(at)}</span><ChevronDown size={14} aria-hidden="true"/>
    </button>
    {open&&<div className={s.extra}>
      {offer&&<b>{group} · {byId(offer.station.quest)?.title} · {offer.size===1?'1 persoană':offer.size+' persoane'}</b>}
      <p>{detail}</p>
      <div>
        {profile>=0&&<button onClick={()=>choose(profile)}>Vezi traseul</button>}
        {group&&<button onClick={()=>isolate(group)}>Istoric {group}</button>}
        {Math.floor(time)!==at&&<button onClick={()=>seek(at)}>Hartă la {clock(at)}</button>}
      </div>
    </div>}
  </div>
}

export function Decisions({clock,log,sim,time,seek,choose,children,selected,inspect,tools}:Props & {tools:ReactNode}){
  const [tab,changeTab]=useState<'live'|'all'|'profiles'>('live')
  const [kind,filter]=useState('')
  const [query,search]=useState('')
  const [limit,setLimit]=useState(batch)
  const text=normalize(query.trim())
  const searching=!!text
  const index=useMemo(()=>searching?log.all.map(row=>keywords(row)+' '+clock(row.at)):[],[log,searching,clock])
  const entries=useMemo(()=>tab==='live'?log.live:log.all.filter((row,i)=>
    (!kind||kind===row.kind)&&(!text||index[i].includes(text))
  ),[tab,log,kind,text,index])
  const total=through(log.all,time)
  const count=through(entries,time)
  const recent=entries.slice(Math.max(0,count-limit),count).reverse()
  function setTab(next:typeof tab){
    inspect(undefined)
    changeTab(next)
  }
  function isolate(id:string){
    seek(time);setTab('all');filter('');search(id);setLimit(batch)
  }
  return <>
    <div className={panel.heading}><h2><Sparkles size={24}/>Decizii AI</h2>{tools}</div>
    <div className={s.tabs} role="group" aria-label="Decizii AI">
      <button aria-pressed={tab==='live'} onClick={()=>setTab('live')}>Flux</button>
      <button aria-pressed={tab==='all'} onClick={()=>{seek(time);setTab('all')}}>Jurnal <span>{format(total)}</span></button>
      <button aria-pressed={tab==='profiles'} onClick={()=>setTab('profiles')}>Profiluri <span>{sim.featured.length}</span></button>
    </div>
    {tab==='profiles'?<div className={s.profiles}>{children}</div>:<>
      {tab==='all'&&<div className={s.filters}>
        <label><Search size={15}/><input aria-label="Caută în jurnal" type="search" placeholder="Grup, zonă, quest" value={query}
          onFocus={()=>seek(time)} onChange={e=>{inspect(undefined);search(e.target.value);setLimit(batch)}}/></label>
        <select aria-label="Tip de eveniment" value={kind} onChange={e=>{inspect(undefined);filter(e.target.value);setLimit(batch)}}>
          <option value="">Toate</option>
          {Object.entries(categories).map(([id,name])=><option key={id} value={id}>{name}</option>)}
        </select>
      </div>}
      <div key={tab+kind+query} className={s.list} aria-label={tab==='all'?'Jurnal de evenimente':'Flux de decizii'} role="region">
        {tab==='all'&&(kind||query)&&<div className={s.matches}><span>{format(count)} {count===1?'rezultat':'rezultate'}</span>
          <button onClick={()=>{inspect(undefined);search('');filter('');setLimit(batch)}}>Șterge filtrele</button></div>}
        {recent.map(entry=><ActivityRow clock={clock} key={entry.at+entry.kind+(entry.group??entry.title)} entry={entry}
          sim={sim} time={time} seek={seek} choose={choose} isolate={isolate} selected={selected} inspect={inspect}/>)}
        {count>limit&&<button className={s.more} onClick={()=>{seek(time);setLimit(limit+batch)}}>Mai vechi · {format(count-limit)}</button>}
        {!count&&<p className={s.empty}>Niciun eveniment până la {clock(time)}.</p>}
      </div>
    </>}
  </>
}
