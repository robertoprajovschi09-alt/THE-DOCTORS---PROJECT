import { LevelButton } from '../adventures/LevelMap'
import { Mascot } from '../adventures/AwardScene'
import { Planet } from '../adventures/Planet'
import { byId } from '../adventures/quests'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { activeDemo, example, identity, scopedKey, suffix } from '../demo/session'
import { personFor } from '../demo/people'
import { usePrefs, useT } from '../ui/prefs'
import { lastConfirmed, usePassport } from './progress'
import { usePassportContext } from './context'
import { fields, questions, savePreference, saveToday, translated, type Field } from './experiences'
import { legacyOptions, readLegacy, saveLegacy, type LegacyKey } from './legacy'
import s from './Passport.module.css'

const detailNames: Record<LegacyKey, [string, string]> = {
  muzica: ['Muzică', 'Music'], artisti: ['Artiști', 'Artists'], mancare: ['Mâncare', 'Food'],
  atractii: ['Atracții', 'Attractions'], spectacole: ['Spectacole', 'Shows'], recompense: ['Recompense', 'Rewards'],
}
const details = Object.keys(detailNames) as LegacyKey[]
type Editor = Field | LegacyKey | 'today'
const cover = '/media/passport-cover.png'
const welcomeKey = scopedKey('nibiru.passport.welcome.v1')

function Welcome({ en }: { en: boolean }) {
  useEffect(() => {
    try { localStorage.setItem(welcomeKey, 'seen') } catch { /* No preferences are required. */ }
  }, [])
  return <main className={s.welcome}>
    <section>
      <Check size={46} className={s.check} aria-hidden />
      <h1>{en ? 'You’re officially a NIBIRU citizen!' : 'Ești oficial cetățean NIBIRU!'}<br />
        {en ? 'See you by the sea!' : 'Ne vedem la mare!'}</h1>
      <p>{en ? 'Your account has been created!' : 'Contul tău a fost creat cu succes!'}</p>
      <small>{en ? 'Demo · Fictional account' : 'Demo · Cont fictiv'}</small>
      <Link to="/pasaport" replace className={s.ready}>
        <img src={cover} width="119" height="160" alt="" />
        {en ? 'Your passport is ready' : 'Pașaportul tău e gata'}
      </Link>
      <Link className={s.primary} replace to="/">{en ? 'Explore events' : 'Explorează evenimentele'}</Link>
      <Link className={s.secondary} replace to="/profile">{en ? 'Go to your account' : 'Mergi la contul tău'}</Link>
    </section>
  </main>
}

function Edit({ edit, initial, other, accountGroup, en, close, save }: {
  edit: Editor; initial: string[]; other: string; accountGroup?: string; en: boolean
  close: () => void; save: (values: string[], other: string) => boolean
}) {
  const [values, setValues] = useState(initial)
  const [text, setText] = useState(other)
  const [error, setError] = useState(false)
  const field = edit === 'today' ? 'group' : edit
  const q = Object.hasOwn(questions, field) ? questions[field as Field] : null
  const options = q ? q.options : legacyOptions[field as LegacyKey].map(v => [v])
  const today = edit === 'today'
  const title = today ? en ? 'Who’s with you today?' : 'Cu cine vii azi?' :
    q ? en ? q.en : q.title : detailNames[field as LegacyKey][en ? 1 : 0]
  const tag = today ? en ? 'My visit' : 'Vizita mea' : field === 'smoking' ? en ? 'Private' : 'Privat' :
    !q || !identity ? en ? 'Saved details' : 'Detalii salvate' : en ? 'Account' : 'Din cont'
  const toggle = (label: string) => {
    setError(false)
    if (values.includes(label)) setValues(values.filter(x => x !== label))
    else setValues(q && !q.multi ? [label] : [...values, label])
  }
  return <main className={s.editor}>
    <header className={s.header}>
      <button onClick={close}><ChevronLeft size={18} />{en ? 'My passport' : 'Pașaportul meu'}</button>
      <small>{tag}</small>
    </header>
    <h1>{title}</h1>
    {today ? <p>{accountGroup && <>{en ? 'Your account shows' : 'În cont ai ales'} „{translated('group', accountGroup, en)}”.<br /></>}
      {en ? 'The change expires at the end of today.' : 'Schimbarea expiră la finalul zilei.'}</p> :
      q && <p>{en ? q.help : q.hint}</p>}
    <div role="group" aria-label={title} className={s.choices}>
      {options.map(([label, hint, english, help], i) => {
        const on = values.includes(label)
        return <button key={label} aria-pressed={on} onClick={() => toggle(label)}>
          {q && <i aria-hidden style={{ backgroundPositionY: -(q.offset + i) * 24 }} />}
          <span>{en && english ? english : label}
            {hint && <small>{en && help ? help : hint}</small>}
          </span>
          <b aria-hidden />
        </button>
      })}
    </div>
    {!q && <label className={s.other}>{en ? 'Other' : 'Altceva'}
      <input maxLength={60} value={text} onChange={e => setText(e.target.value)} />
    </label>}
    {edit === 'smoking' && <>
      {!values.length && <strong>{en ? 'No answer' : 'Fără răspuns'}</strong>}
      <p>{en ? 'Your answer stays private. It is never used for ads or to infer interests.' :
        'Răspunsul rămâne privat. Nu îl folosim pentru reclame sau pentru a deduce ce îți place.'}</p>
    </>}
    <footer>
      {error && <p role="alert">{en ? 'Could not save. Please retry.' : 'Nu am putut salva. Reîncearcă.'}</p>}
      <button className={s.primary} disabled={today && !values.length}
        onClick={() => { if (!save(values, text)) setError(true) }}>
        {today ? en ? 'Change for today only' : 'Schimbă doar pentru azi' : en ? 'Save' : 'Salvează'}
      </button>
      {today ? <p>{en ? 'Your account preference stays the same.' : 'Preferința din cont rămâne neschimbată.'}</p> :
        <button className={s.skip} onClick={close}>{q ? en ? 'Skip this step' : 'Treci peste acest pas' : en ? 'Cancel' : 'Renunță'}</button>}
    </footer>
  </main>
}

export default function Passport() {
  const { state, search } = useLocation()
  const t = useT()
  const prefs = usePrefs()
  const en = prefs.lang === 'en'
  const { progress, error, refresh } = usePassport()
  const data = progress ?? lastConfirmed()
  const { preferences, group, today, visit, day, refresh: reread } = usePassportContext()
  const [showWelcome] = useState(() => {
    if (example?.id !== 'daria' || new URLSearchParams(search).get('cont') !== 'nou') return false
    try { return !localStorage.getItem(welcomeKey) } catch { return true }
  })
  const [edit, setEdit] = useState<Editor | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [showDetails, setShowDetails] = useState(false)
  const [clock, setClock] = useState(Date.now)
  const expires = data?.offer?.expires
  useEffect(() => {
    if (!expires || expires <= Date.now()) return
    const handle = window.setTimeout(() => setClock(Date.now()), expires - Date.now() + 10)
    return () => clearTimeout(handle)
  }, [expires])
  useEffect(() => { window.scrollTo(0, 0) }, [edit, expanded, showDetails, search])
  const back = state?.fromVouchers ? ['/profile/vouchers', t('vouchers')] :
    state?.fromQuests ? ['/adventures', 'Quests'] : ['/profile', t('profile')]
  const returnLink = <Link to={back[0]}><ChevronLeft size={19} />{back[1]}</Link>
  const retry = <button onClick={refresh}>{en ? 'Retry' : 'Reîncearcă'}</button>
  if (!data) return <main className={s.page}>
    <header className={s.header}>{returnLink}</header>
    <h1>{t('passport')}</h1>
    <div className={s.state}>
      {error ? <>
        <strong role="alert">{en ? 'Could not load your passport' : 'Nu am putut încărca pașaportul'}</strong>
        {retry}
      </> : <p role="status">{en ? 'Loading your passport…' : 'Se încarcă pașaportul…'}</p>}
      <Link to="/tickets">{t('myTickets')}</Link>
      <Link to="/">{en ? 'Explore events' : 'Explorează evenimentele'}</Link>
    </div>
  </main>
  if (showWelcome && search && progress && !error) return <Welcome en={en} />
  const legacy = readLegacy(suffix, personFor(activeDemo?.id)?.answers)
  const savedDetails = details.filter(k => legacy.answers[k].length || legacy.other[k])
  const hasPrefs = fields.some(k => preferences[k].length)
  const blank = en ? 'No answer' : 'Fără răspuns'
  const close = () => setEdit(null)
  if (edit) {
    const field = fields.find(f => f === edit)
    const detail = edit as LegacyKey
    const initial = edit === 'today' ? group && group !== 'Prieteni' ? [group] : [] :
      field ? preferences[field] : legacy.answers[detail]
    return <Edit key={edit === 'today' ? day : edit} edit={edit} initial={initial} other={legacy.other[detail] ?? ''}
      accountGroup={preferences.group[0]} en={en} close={close} save={(values, text) => {
        const ok = edit === 'today' ? saveToday(suffix, visit, { group: values[0] }) :
          field ? savePreference(suffix, field, values) : saveLegacy(suffix, detail, values, text)
        if (ok) { reread(); setExpanded(false); setShowDetails(false); close() }
        return ok
      }} />
  }
  const offer = data.offer && data.offer.expires > Math.max(clock, Date.now()) ? data.offer : null
  const recent = progress?.steps.filter(step => step.id !== 'worlds').at(-1)
  const mission = byId(offer?.id ?? recent?.id ?? '')
  const completed = mission && progress ? progress.steps.filter(step => step.id === mission.id).length : 0
  const finished = mission && progress?.stamps.some(row=>row.id===mission.id)
  const action = !offer ? 'Quests' : offer.accepted ? en ? 'Resume quest' : 'Reia misiunea' : en ? 'View invite' : 'Vezi invitația'
  const name = identity?.name ?? (prefs.name === 'Profil personal' ? en ? 'My profile' : 'Profil personal' : prefs.name.trim().split(/\s+/)[0])
  const optional = en ? 'Add preferences' : 'Adaugă preferințe'
  const old = en ? 'Saved details' : 'Detalii salvate'
  const row = (key: Editor, title: string, value: string) => <button key={key} className={s.row} onClick={() => setEdit(key)}>
    <span><small>{title}</small>{value}</span><ChevronRight size={17} />
  </button>
  const fieldRows = (expanded ? fields : fields.filter(f => f !== 'smoking')).map(k =>
    row(k, en ? questions[k].en : questions[k].title, preferences[k].map(v => translated(k, v, en)).join(', ') || blank))
  if (expanded || showDetails) return <main className={s.page}>
    <header className={s.header}><button onClick={() => { setExpanded(false); setShowDetails(false) }}>
      <ChevronLeft size={18} />{t('passport')}</button></header>
    <h1>{expanded ? optional : old}</h1>
    {expanded ? fieldRows : savedDetails.map(k => row(k, detailNames[k][en ? 1 : 0], [...legacy.answers[k], legacy.other[k]].filter(Boolean).join(', ')))}
  </main>

  return <main className={s.page}>
    <header className={s.header}>{returnLink}<Link className={s.quest} to="/adventures">{action}</Link></header>
    <h1>{t('passport')}</h1>
    <section className={s.card} aria-label={t('passport')}>
      <img src={cover} alt="NIBIRU Passport" width="112" height="151" />
      <div>
        <small>{identity ? en ? 'Fictional profile' : 'Profil fictiv' : en ? 'Guest · Demo' : 'Anonim · Demo'}</small>
        <strong>{name}</strong>
        <LevelButton xp={data.xp} className={s.levelButton}><Mascot/>{en ? 'Level' : 'Nivel'} {data.level}<ChevronRight size={16}/></LevelButton>
        <span>{data.xp} XP &nbsp;·&nbsp; {data.coins} {en ? 'coins' : 'monede'}</span>
      </div>
    </section>
    {(error || !progress) && <div role="status" className={s.stale}>{en ? 'Last confirmed data' : 'Ultimele date confirmate'} {error && retry}</div>}
    {mission && progress && (offer?.accepted || completed>0) && <Link className={s.constellation} to="/adventures">
      <strong>{en ? 'Your constellation' : 'Constelația ta'}</strong>
      <span>{finished && completed<mission.total ? en ? 'Completed · Demo' : 'Finalizată · Demo' : `${completed} ${en ? 'of' : 'din'} ${mission.total}`}</span>
      <small>{mission.title}</small>
      <div aria-hidden="true"><i style={{width:finished ? '100%' : 100*completed/mission.total+'%'}}><Planet size={27}/></i></div>
    </Link>}
    <h2>{en ? 'My preferences' : 'Preferințele mele'}</h2>
    {hasPrefs ? <>
      {fieldRows}
      <button className={s.subrow} onClick={() => setEdit('smoking')}>
        {en ? 'Private preferences' : 'Preferințe private'}<ChevronRight size={17} />
      </button>
    </> : <div className={s.empty}>
      <p>{en ? 'No preferences added.' : 'Nu ai adăugat preferințe.'}</p>
      <p>{en ? 'You can add them anytime.' : 'Poți face asta oricând.'}</p>
      <button onClick={() => setExpanded(true)}>{optional}</button>
    </div>}
    {!!savedDetails.length && <button className={s.subrow} onClick={() => setShowDetails(true)}>{old}<ChevronRight size={17} /></button>}
    <h2>{en ? 'My visit' : 'Vizita mea'}</h2>
    <button className={s.visit} data-today={!!today.group} onClick={() => setEdit('today')}>
      <span>{group ? translated('group', group, en) : en ? 'Choose your group' : 'Alege grupul'}
        <small>{today.group ? en ? 'Today only' : 'Doar pentru azi' : visit ? en ? 'Current visit' : 'Vizita curentă' :
          group ? en ? 'Suggested by your account' : 'Sugestie din cont' : en ? 'Optional, today only' : 'Opțional, doar pentru azi'}</small>
      </span>
      <b>{group ? en ? 'Change' : 'Schimbă' : en ? 'Choose' : 'Alege'}</b>
    </button>
    <Link className={s.vouchers} to="/profile/vouchers">{en ? 'My vouchers' : 'Voucherele mele'}<ChevronRight size={18} /></Link>
    {!hasPrefs && <Link className={s.explore} to="/">{en ? 'Explore events' : 'Explorează evenimentele'}</Link>}
  </main>
}
