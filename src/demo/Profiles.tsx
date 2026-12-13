import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, ArrowUpRight, BookOpen, Check, ChevronRight, Coins, Gift, MapPin, Orbit, Route, Store, UsersRound } from 'lucide-react'
import { usePrefs, useT } from '../ui/prefs'
import { LevelButton } from '../adventures/LevelMap'
import { byId } from '../adventures/quests'
import { usePassport } from '../passport/progress'
import { useSavedPlan } from '../planner/storage'
import { PEOPLE, passportExamples, type DemoPerson } from './people'
import { activeDemo, identity, readAnswers, switchProfile } from './session'
import s from './Profiles.module.css'

const group = { familie: '2 adulți și 2 copii', singur: 'Individual', cuplu: 'Cuplu' }

export function Planet({ kind }: { kind: DemoPerson['kind'] | 'prieteni' }) {
  return <svg className={s.planet} viewBox="0 0 124 120" aria-hidden="true" fill="none" stroke="#111" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <g transform="rotate(-13 62 60)">
      <circle cx="64" cy="65" r="42" stroke="none" fill="#111" />
      <circle cx="62" cy="59" r="42" fill="#fffdf2" />
      {kind === 'prieteni' ? <>
        <path d="M25 42h74l-2 4H94C94 70 66 66 65 47h-5C59 68 31 68 30 46h-5Z" fill="#111" />
        <path stroke="#fff" d="m43 49-4 5m41-5-4 5" />
        <path d="M51 71q12 11 22 0" />
        <circle cx="92" cy="85" r="15" fill="var(--yellow)" />
        <circle cx="25" cy="83" r="15" fill="var(--blue)" />
        {[25,92].map(x => <path key={x} transform={'translate('+x+' 83)'} d="M-5 -3v3m10-3v3m-9 5q4 4 8 0" />)}
      </> : kind === 'familie' ? <>
        <path d="M22 51C-25 64 37 81 94 68Q134 58 102 51" strokeWidth="5"/>
        <ellipse cx="46" cy="46" rx="4" ry="7" fill="#111" />
        <ellipse cx="70" cy="46" rx="4" ry="7" fill="#111" />
        <path d="M52 56q6 8 13 0" />
        <circle cx="94" cy="77" r="16" fill="var(--pink)" />
        <path d="M87 73v4m11-4v4m-9 5q4 4 8 0"/>
      </> : kind === 'singur' ? <>
        <path d="M19 54C19 -6 106 -6 106 54" strokeWidth="8"/>
        <g fill="var(--purple)"><rect x="11" y="46" width="17" height="32" rx="7"/><rect x="97" y="46" width="17" height="32" rx="7"/></g>
        <path d="M39 54q6-10 14 0m17 0q7-10 14 0M51 67q11 14 22 0" strokeWidth="4" />
        <path d="M85 12l-7 14h8l-3 13 15-18h-9l7-9z" fill="var(--yellow)" />
      </> : <>
        {[46,78].map(x=><path key={x} transform={'translate('+x+' 57)'} d="M0 5C-29-13 -6-28 0-15C8-27 28-13 0 5Z" fill="var(--pink)" />)}
        <path d="M48 69Q61 94 76 69Z" fill="#111" />
      </>}
    </g>
    <path d="M12 9l2 8 8 2-8 2-2 8-2-8-8-2 8-2zm97 78 3 10 9 2-9 2-3 10-2-10-10-2 10-2z" strokeWidth="2" fill="#fff"/>
  </svg>
}

export default function Profiles() {
  const [blocked, setBlocked] = useState(false)
  const choose = (person: { id: string } | null, to = '/profile') => {
    try { switchProfile(person, to) } catch { setBlocked(true) }
  }
  return <main className={s.page}>
    <Link className={s.back} to="/profile"><ArrowLeft size={18} />Contul meu</Link>
    <h1>Profiluri demo</h1>
    <p>Alege cine vine la NIBIRU. Planul, questurile și ofertele se schimbă în funcție de profil.</p>
    <div className={s.profiles}>
      {PEOPLE.map(p => <button key={p.id} data-person={p.id} aria-current={p.id === activeDemo?.id}
          className={s.card + ' ' + s[p.kind]} onClick={() => choose(p)}>
        <span className={s.caption}>{group[p.kind]}</span>
        <strong>{p.name}</strong>
        <span className={s.interests}>{byId(p.quests[0])?.title} · {p.restaurant}</span>
        <span className={s.status}>{p.id === activeDemo?.id ? <><Check size={14} /> Activ</> : <>{p.variant ? 'Plan ' + p.variant.toLowerCase() : 'Plan interactiv'}<ArrowUpRight size={15} strokeWidth={3} /></>}</span>
        <Planet kind={p.kind}/>
      </button>)}
    </div>
    <section aria-label="Pașaportul meu · conturi fictive">
      <p className={s.note}>Pașaportul meu · conturi fictive</p>
      {passportExamples.map(p => <button key={p.id} className={s.link + ' ' + s.restore}
        data-person={p.id} aria-current={identity?.id === p.id}
        onClick={() => choose(p, p.id === 'daria' ? '/pasaport?cont=nou' : '/pasaport')}>
        {p.name} · {p.id === 'mara' ? 'Preferințe salvate' : 'Cont nou, fără răspunsuri'}
        <ChevronRight size={16} />
      </button>)}
    </section>
    {blocked && <p role="alert">Permite stocarea în browser ca să schimbi profilul.</p>}
    {identity && <button className={s.restore} onClick={() => choose(null)}><ArrowLeft size={17} /> Revino la profilul meu</button>}
    <p className={s.note}>Fiecare profil are progres separat pe acest dispozitiv. Profilul ales rămâne activ în fila curentă.</p>
  </main>
}

export function ProfileLink() {
  return <Link className={s.link} to="/demo"><UsersRound size={20} />Profiluri demo<ChevronRight size={18} /></Link>
}

export function DemoSummary({ person }: { person: DemoPerson }) {
  const t = useT()
  const { lang } = usePrefs()
  const { progress, error, refresh } = usePassport()
  const plan = useSavedPlan()
  const artists = readAnswers(person).artisti
  const mission = progress?.offer?.id ?? person.quests.find(id => !progress?.stamps.some(st => st.id === id))
  return <section className={s.summary}>
    <div className={s.card + ' ' + s[person.kind]}>
      <span className={s.caption}>Demo · {group[person.kind]}</span>
      <strong>{person.name}</strong>
      <span className={s.interests}>{progress ? <><LevelButton xp={progress.xp} className={s.levelButton}>Nivel {progress.level}<ChevronRight size={13}/></LevelButton> · {progress.xp} XP · <Coins size={13} /> {progress.coins}</> : 'Pașaport NIBIRU'}</span>
      <Link className={s.status} to="/demo">Schimbă profilul <ChevronRight size={15}/></Link>
      <Planet kind={person.kind} />
    </div>
    {error && <button className={s.restore} onClick={refresh}>{error} Reîncearcă</button>}
    <Link className={s.primary} to="/plan"><Route size={21}/>{plan ? 'Vezi planul' + (plan.variant ? ' · ' + plan.variant : '') : 'Fă-mi planul'}<ArrowUpRight size={20}/></Link>
    <nav className={s.shortcuts}>
      <Link to="/adventures"><Orbit size={21} /><span><b>Quests</b>{mission ? byId(mission)?.title : 'Misiunile tale'}</span><ChevronRight size={18}/></Link>
      <Link to="/map?gps=1"><MapPin size={21}/><span><b>GPS demo</b>Mută profilul pe hartă</span><ChevronRight size={18}/></Link>
      <Link to="/shop"><Store size={21}/><span><b>Weekly Shop</b>Oferte {person.restaurant}</span><ChevronRight size={18}/></Link>
      <Link to="/profile/vouchers"><Gift size={21}/><span><b>Vouchere</b>{progress?.purchases.filter(p => !p.usedAt).length ?? 0} din shop nefolosite</span><ChevronRight size={18}/></Link>
      <Link to="/pasaport">
        <BookOpen size={21}/>
        <span className={s.artists}>
          <b>{t('passport')}</b>
          {!!artists.length && <>{lang === 'en' ? 'Favorite artists' : 'Artiști preferați'} · {artists.join(', ')}</>}
        </span>
        <ChevronRight size={18}/>
      </Link>
    </nav>
  </section>
}
