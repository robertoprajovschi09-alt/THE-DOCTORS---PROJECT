import { useCatalog } from '../home/catalog'
import { eventsDuring } from '../planner/itineraries'
import { useEffect, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { ArrowRight, BookOpen, Clock3, Map, Music2, Pencil, ShoppingBag, Radio } from 'lucide-react'
import { QuestArt } from '../adventures/QuestArt'
import { activeDemo } from '../demo/session'
import { usePrefs } from '../ui/prefs'
import { usePassport } from '../passport/progress'
import { useQuestProfile } from '../passport/context'
import { nextMission, restaurantOffer } from './nowRules'
import s from './Now.module.css'

export function Now() {
  const en = usePrefs().lang === 'en'
  const { visit, original, person: effective, size } = useQuestProfile()
  const { beerEvents } = useCatalog()
  const person = original && effective && size ? { ...original, ...effective, size } : null
  const { progress, refresh, error } = usePassport()
  const [now, setNow] = useState(Date.now)
  const expiry = progress?.offer?.expires
  useEffect(() => {
    const update = () => { setNow(Date.now()); refresh() }
    const interval = window.setInterval(update, progress?.room ? 6000 : 20000)
    const timeout = expiry && window.setTimeout(update, Math.max(1000, expiry - Date.now() + 300))
    return () => { clearInterval(interval); clearTimeout(timeout) }
  }, [progress?.room, expiry, refresh])
  if (!person) return null
  const showMusic = visit?.interests.includes('muzica')
  const events = showMusic ? eventsDuring(person.planner, beerEvents) : []
  const artist = events.find(event => person.answers.artisti.includes(event.artist)) ?? events[0]
  const label = person.name + (visit && person.size > 1 ? ' · ' + person.size : '')
  const pick = progress && !error ? nextMission(person, progress, now) : null
  const deal = progress && pick ? restaurantOffer(person, progress, pick) : undefined
  const map = pick?.state === 'quest' ? '/map?pin=' + pick.zone.id + '&from=promenada' : '/map'
  const color = pick?.state === 'quest' ? pick.quest.color : 'pink'

  return <section className={s.card} aria-label="NIBIRU NOW" style={{ '--accent': 'var(--' + color + ')' } as CSSProperties}>
    <header>
      <h2><Radio aria-hidden="true" size={15} strokeWidth={2.5} /> NIBIRU NOW</h2>
      <Link to={activeDemo ? '/demo' : '/start'} aria-label={(activeDemo ? 'Schimbă profilul ' : 'Modifică vizita ') + label}>
        {label} <Pencil size={13} />
      </Link>
    </header>
    {error ? <div className={s.wait} role="alert">Nu putem verifica locurile. <button onClick={refresh}>Reîncearcă</button></div>
      : !pick ? <div className={s.wait} role="status">Căutăm experiențe potrivite…</div>
      : pick.state === 'quest' ? <Link className={s.action} to={pick.to} state={{ fromNow: true }}>
        <span className={s.art}><QuestArt level={pick.quest.level} /></span>
        <span className={s.body}>
          <strong>{pick.quest.title}</strong>
          <span>{pick.point.quest === 'beat' ? pick.zone.name : pick.point.name} · {pick.point.cost}</span>
          <b>{pick.offer ? pick.offer.accepted ? 'Reia misiunea' : 'Vezi invitația'
            : pick.count ? 'Continuă misiunea' : 'Descoperă misiunea'}
            {pick.count > 0 && ' · ' + pick.count + '/' + pick.quest.total}
          </b>
        </span>
        <ArrowRight size={22} />
      </Link> : <Link className={s.action} to={pick.state === 'unavailable' ? '/map' : '/pasaport'}>
        {pick.state === 'complete' ? <BookOpen size={32} /> : <Clock3 size={32} />}
        <span className={s.body}>
          <strong>{pick.state === 'complete' ? 'Ai bifat cele 5 misiuni!' : pick.state === 'tomorrow'
            ? 'Revino mâine pentru o lume nouă' : 'Nicio oprire disponibilă'}</strong>
          <span>{pick.state === 'unavailable' ? 'Vezi zonele pe hartă sau revino mai târziu.' : (en ? 'View your passport.' : 'Vezi pașaportul tău.')}</span>
        </span>
        <ArrowRight size={20} />
      </Link>}
    {showMusic && <Link className={s.music} to={artist ? '/tickets/' + artist.id : '/calendar'}>
      <Music2 size={16}/> <span>{artist ? artist.artist + ' · ' + artist.date + ' · Berăria Nibiru' : 'Vezi calendarul concertelor'}</span><ArrowRight size={16}/>
    </Link>}
    <footer>
      <Link to={map}><Map size={16}/> Hartă</Link>
      <Link to={deal ? '/shop?item=' + deal.id : '/shop'}><ShoppingBag size={16}/> Weekly Shop{deal && ' · ' + deal.brand}</Link>
    </footer>
  </section>
}
