import { VisitLink } from '../visit/VisitCard'
import { activeDemo, endSession, example } from '../demo/session'
import { DemoSummary, ProfileLink } from '../demo/Profiles'
import { useState, type ComponentType, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { BookOpen } from 'lucide-react'
import { clearSelection, useSelection } from '../tickets/store'
import {
  IcPencil as Pencil, IcArrowRight as ArrowRight, IcChevronRight as ChevronRight, IcChevronLeft as ChevronLeft, IcTickets as Tickets,
  IcDoc as FileText, IcDoc as Receipt, IcGoblet as Wine, IcUserSolid as UserRound, IcLock as Lock, IcBell as Bell, IcPin as MapPin,
  IcMoon as Moon, IcGlobe as Globe, IcQuestion as CircleHelp, IcInfo as Info, IcList as List, IcPhone as Phone, IcBug as Bug, IcLogout as LogOut,
} from '../ui/icons'
import { usePrefs, setPrefs, resetPrefs, useT, type StringKey } from '../ui/prefs'
import { useQuests, leave } from '../adventures/session'
import { ProfileVouchers } from '../adventures/Rewards'
import s from './Profile.module.css'

type Row = { key: StringKey; Icon: ComponentType<{ size: number; className: string }>; to?: string; noChevron?: boolean; right?: ReactNode }

function Section({ title, rows }: { title?: StringKey; rows: Row[] }) {
  const t = useT()
  return (
    <section>
      {title && <h2 className={s.secTitle}>{t(title)}</h2>}
      {rows.map(({ key, Icon, to, noChevron, right }) => {
        const body = (
          <>
            <Icon size={24} className={s.rowIcon} />
            <span className={s.rowLabel}>{t(key)}</span>
            {right ?? (!noChevron && <ChevronRight size={18} className={s.chev} />)}
          </>
        )
        return right
          ? <div key={key} className={s.row}>{body}</div>
          : <Link key={key} to={to ?? `/profile/${key}`} className={s.row}>{body}</Link>
      })}
    </section>
  )
}

function Segmented<T extends string>({ options, value, onChange }: { options: T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className={s.seg} role="radiogroup">
      {options.map(o => (
        <button key={o} role="radio" aria-checked={o === value} className={o === value ? s.segOn : ''} onClick={() => onChange(o)}>
          {o.toUpperCase()}
        </button>
      ))}
    </div>
  )
}

export default function Profile() {
  const prefs = usePrefs()
  const { tickets } = useSelection()
  const t = useT()
  const [exitFailed, setExitFailed] = useState(false)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState({ name: prefs.name, email: prefs.email })

  return (
    <main className={s.page}>
      <h1 className={s.title}>{t('account')}</h1>

      {activeDemo ? <DemoSummary person={activeDemo} /> : example ? <>
        <div className={s.card}>
          <div className={s.avatar}>{example.name[0]}</div>
          <div className={s.who}><strong>{example.name}</strong><span>Profil fictiv · Demo</span></div>
        </div>
        <ProfileLink />
      </> : <>
      <div className={s.card}>
        <div className={s.avatar}>{prefs.name.trim().charAt(0).toUpperCase() || '?'}</div>
        {editing ? (
          <form
            className={s.form}
            onSubmit={e => {
              e.preventDefault()
              if (!draft.name.trim()) return
              setPrefs({ name: draft.name.trim(), email: draft.email.trim() })
              setEditing(false)
            }}
          >
            <small>{prefs.lang === 'ro' ? 'Profil demo · Folosește date fictive.' : 'Demo only · Use fictional data.'}</small>
            <input aria-label={t('name')} value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} required maxLength={40} />
            <input aria-label={t('email')} type="email" autoComplete="off" value={draft.email} onChange={e => setDraft({ ...draft, email: e.target.value })} maxLength={60} />
            <div className={s.formBtns}>
              <button type="submit" className={s.save}>{t('save')}</button>
              <button type="button" onClick={() => setEditing(false)}>{t('cancel')}</button>
            </div>
          </form>
        ) : (
          <>
            <div className={s.who}>
              <strong>{prefs.name}</strong>
              <span>{prefs.email}</span>
              <em className={s.badge}>{t('active')}</em>
            </div>
            <button
              className={s.edit}
              aria-label={t('edit')}
              onClick={() => { setDraft({ name: prefs.name, email: prefs.email }); setEditing(true) }}
            >
              <Pencil size={18} fill="currentColor" />
            </button>
          </>
        )}
      </div>

      <VisitLink />
      <ProfileLink />
      <div className={s.notice}>
        {tickets.length > 0 ? (
          <Link to="/tickets">{t('myTickets')} ({tickets.length}) · Demo <ArrowRight size={14} /></Link>
        ) : <>
          <h3>{t('noTicket')}</h3>
          <p>{t('noTicketText')}</p>
          <Link to="/">{t('explore')} <ArrowRight size={14} /></Link>
        </>}
      </div>

      </>}
      <Section title="secTickets" rows={[
        { key: 'myTickets', Icon: Tickets, to: '/tickets' },
        { key: 'orders', Icon: FileText },
        { key: 'rates', Icon: Receipt },
        { key: 'vouchers', Icon: Wine },
        ...(!activeDemo ? [{ key: 'passport' as const, Icon: BookOpen, to: '/pasaport' }] : []),
      ]} />
      <Section title="secAccount" rows={[
        { key: 'myData', Icon: UserRound },
        { key: 'security', Icon: Lock },
      ]} />
      <Section title="secPrefs" rows={[
        { key: 'notifications', Icon: Bell },
        { key: 'location', Icon: MapPin },
        { key: 'theme', Icon: Moon, right: <Segmented options={['light', 'dark']} value={prefs.theme} onChange={theme => setPrefs({ theme })} /> },
        { key: 'language', Icon: Globe, right: <Segmented options={['ro', 'en']} value={prefs.lang} onChange={lang => setPrefs({ lang })} /> },
      ]} />
      <Section title="secHelp" rows={[
        { key: 'faq', Icon: CircleHelp, to: '/faq' },
        { key: 'about', Icon: Info },
        { key: 'rules', Icon: List },
        { key: 'parental', Icon: List },
        { key: 'contact', Icon: Phone },
        { key: 'report', Icon: Bug, noChevron: true },
      ]} />

      <nav className={s.legal}>
        {(['privacy', 'campaigns', 'terms', 'cookies'] as const).map(k => <Link key={k} to={`/profile/${k}`}>{t(k)}</Link>)}
      </nav>

      {activeDemo ? <Link className={s.row} to="/demo">Schimbă profilul demo</Link> : <button className={`${s.row} ${s.logout}`} onClick={() => {
        try {
          if (!example) { clearSelection(); resetPrefs() }
          endSession()
        } catch { setExitFailed(true) }
      }}>
        <LogOut size={24} className={s.rowIcon} />
        <span className={s.rowLabel}>{t('logout')}</span>
        <ChevronRight size={18} className={s.chev} />
      </button>}
      {exitFailed && <p role="alert">Nu am putut închide sesiunea. Reîncearcă.</p>}
    </main>
  )
}

// Voucherele folosesc nivelul pașaportului. Restul subpaginilor sunt demonstrative.
export function ProfilePage() {
  const {enabled}=useQuests()
  const [stopError,setStopError]=useState(false)
  const en=usePrefs().lang==='en'
  const { page } = useParams()
  const t = useT()
  const navigate = useNavigate()
  const known = page && Object.hasOwn({ orders: 1, rates: 1, vouchers: 1, myData: 1, security: 1, notifications: 1, location: 1, faq: 1, about: 1, rules: 1, parental: 1, contact: 1, report: 1, privacy: 1, campaigns: 1, terms: 1, cookies: 1 }, page)
  return (
    <main className={s.page}>
      <button className={s.back} onClick={() => navigate('/profile')}><ChevronLeft size={20} /> {t('back')}</button>
      <h1 className={s.title}>{known ? t(page as StringKey) : t('account')}</h1>
      {page === 'vouchers' ? <ProfileVouchers /> : page==='location' ? <>
        <p className={s.soon}>{enabled ? en?'Location is enabled for Quests during this visit.':'Localizarea pentru Quests este activă în această vizită.'
          : en?'Location for Quests is off.':'Localizarea pentru Quests este oprită.'}</p>
        {stopError && <p role="alert">Nu am putut confirma eliberarea locurilor.</p>}
        {enabled || stopError ? <button className={s.back} onClick={()=>void leave().then(()=>setStopError(false),()=>setStopError(true))}>
          {en?'Stop Quests and location':'Oprește Quests și localizarea'}</button> : <Link className={s.back} to="/adventures">Quests <ChevronRight size={17}/></Link>}
      </> : <p className={s.soon}>{t('soon')}</p>}
    </main>
  )
}
