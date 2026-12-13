import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { scopedKey } from '../demo/session'
import { play, useQuestClock } from '../adventures/session'
import { selectionLabel } from '../adventures/venue'
import { Planet } from '../adventures/Planet'
import { byId } from '../adventures/quests'
import { NavLink, useLocation } from 'react-router'
import { IcHome as House, IcTicket as Ticket, IcPin as MapPin, IcCalendar as CalendarDays, IcUser as User, IcCompass } from '../ui/icons'
import { useT, type StringKey } from '../ui/prefs'
import s from './BottomNav.module.css'

const tabs: { to: string; label: StringKey; Icon: typeof House }[] = [
  { to: '/', label: 'home', Icon: House },
  { to: '/tickets', label: 'tickets', Icon: Ticket },
  { to: '/adventures', label: 'quests', Icon: IcCompass },
  { to: '/map', label: 'map', Icon: MapPin },
  { to: '/calendar', label: 'calendar', Icon: CalendarDays },
  { to: '/profile', label: 'profile', Icon: User },
]

export function BottomNav() {
  const t = useT()
  const {active,offer,progress,unread,point}=useQuestClock()
  const quest=offer && byId(offer.id)
  const count=quest && progress ? progress.steps.filter(s=>s.id===quest.id).length:0
  const status=unread?' · Invitație nouă':offer?.accepted && quest?' · '+count+' din '+quest.total:active?'':' · Inactiv'
  const { pathname } = useLocation()
  const [toast,setToast]=useState('')
  const id=unread && offer ? offer.key : ''
  const safe=pathname==='/' || pathname==='/map' || pathname==='/calendar'
  useEffect(()=>{
    if(!safe || !id || document.hidden || document.querySelector('dialog[open]'))return
    const name=scopedKey('nibiru.quests.notice')
    try {
      if(sessionStorage.getItem(name)===id)return
    }catch{ /* no storage */ }
    const show=setTimeout(()=>{
      if(document.hidden || document.querySelector('dialog[open]'))return
      try {sessionStorage.setItem(name,id)} catch{ /* transient */ }
      setToast(id)
    },250)
    const hide=setTimeout(()=>setToast(''),12000)
    return ()=>{clearTimeout(show);clearTimeout(hide)}
  },[safe,id])
  return <>
    {safe && id && toast===id && offer && quest && point && <aside className={s.invite} aria-live="polite">
      <Link to="/adventures">
        <Planet size={36}/>
        <span><strong>{quest.title} · Invitație nouă</strong>
        <small>{point.name} · {point.walk} min · {point.cost}</small>
        <b>{offer.selection && selectionLabel(offer.selection)+' · '}Vezi invitația →</b></span>
      </Link>
      <button onClick={()=>{setToast('');void play({action:'release',offerId:offer.key}).catch(()=>setToast(id))}}>Nu acum</button>
    </aside>}
    <nav className={s.nav} aria-label="Navigare">
      {tabs.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} end={to === '/'} aria-label={t(label)+(label==='quests'?status:'')} className={({ isActive }) => `${s.tab} ${label==='quests'?s.quests:''} ${isActive || (to === '/' && pathname === '/plan') ? s.active : ''}`}>
          {label==='quests'?<span className={s.planet}>
            <Planet muted={!active} progress={offer?.accepted && quest?count/quest.total:undefined}/>
            {unread && <i/>}
          </span>:<Icon size={26} strokeWidth={2} />}
          <span className={s.label}>{t(label)}</span>
        </NavLink>
      ))}
    </nav>
  </>
}
