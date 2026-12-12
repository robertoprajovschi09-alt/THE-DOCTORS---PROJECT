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
  const { pathname } = useLocation()
  return (
    <nav className={s.nav} aria-label="Navigare">
      {tabs.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} end={to === '/'} aria-label={t(label)} className={({ isActive }) => `${s.tab} ${isActive || (to === '/' && pathname === '/plan') ? s.active : ''}`}>
          <Icon size={26} strokeWidth={2} />
          <span className={s.label}>{t(label)}</span>
        </NavLink>
      ))}
    </nav>
  )
}
