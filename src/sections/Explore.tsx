import { Link, useParams } from 'react-router'
import { useCatalog } from '../home/catalog'
import { IcChevronDown, IcChevronLeft, IcChevronRight, IcPadel, IcPin } from '../ui/icons'
import { Poster } from '../ui/Poster'
import { useT } from '../ui/prefs'
import s from './Explore.module.css'

function Heading({ title, back = '/' }: { title: string; back?: string }) {
  const t = useT()
  return (
    <header className={s.heading}>
      <Link to={back}><IcChevronLeft size={18} />{back === '/' ? t('home') : t('map')}</Link>
      <h1>{title}</h1>
    </header>
  )
}

// «15 – 18 iulie», «31 iulie – 1 august» și «24 iun.» se ordonează după prima zi.
const months = Array.from({ length: 12 }, (_, i) =>
  new Date(2027, i, 1).toLocaleDateString('ro', { month: 'long' }))

function start(date: string) {
  const day = parseInt(date, 10)
  const month = date.match(/[a-z]{3}/i)?.[0].toLowerCase()
  return { day, month, order: months.findIndex(m => m.slice(0, 3) === month) * 100 + day }
}

function Programme({ venue }: { venue?: string }) {
  const { beerEvents, festivals } = useCatalog()
  const events = [
    ...beerEvents.map(e => ({ id: e.id, date: e.date, title: e.artist, place: 'Berăria Nibiru', venue: 'beraria' })),
    ...festivals.map(e => ({ id: e.id, date: e.dates, title: e.name, place: 'Nibiru Arena', venue: 'arena' })),
  ].filter(e => !venue || e.venue === venue)
    .map(e => ({ ...e, ...start(e.date) }))
    .sort((a, b) => a.order - b.order)

  return events.map(e => (
    <Link key={e.id} to={`/tickets/${e.id}`} className={s.row}>
      <span className={s.date}>{e.day}<small>{e.month}</small></span>
      <span className={s.info}>
        <strong>{e.title}</strong>
        <span>{e.date}{!venue && ` · ${e.place}`}</span>
      </span>
      <IcChevronRight size={18} />
    </Link>
  ))
}

export function Calendar() {
  const t = useT()
  return (
    <main className={s.page}>
      <Heading title={t('calendar') + ' 2027'} />
      <Programme />
    </main>
  )
}

export function Places() {
  const { locations } = useCatalog()
  const { id } = useParams()
  const t = useT()
  const place = locations.find(l => l.id === id)

  if (place || id === 'padel') {
    return (
      <main className={s.page}>
        <Heading title={place?.name ?? 'Padel'} back="/map" />
        <div className={s.hero}>
          {place ? <><Poster title={place.name} hue={place.hue} src={place.img} className={s.cover} />{!place.img && <IcPin size={48} />}</> : <IcPadel size={52} />}
        </div>
        <p>{place?.sub ?? 'Padel apare în lista de activități. Rezervările de teren sunt indisponibile în demo.'}</p>
        {(id === 'beraria' || id === 'arena') && (
          <section><h2>Evenimente</h2><Programme venue={id} /></section>
        )}
      </main>
    )
  }

  return (
    <main className={s.page}>
      <Heading title={t('map')} />
      {locations.map(l => (
        <Link key={l.id} to={`/map/${l.id}`} className={s.row}>
          <Poster title={l.name} hue={l.hue} src={l.img} className={s.cover} />
          <span className={s.info}><strong>{l.name}</strong><span>{l.sub}</span></span>
          <IcChevronRight size={18} />
        </Link>
      ))}
      <Link to="/map/padel" className={s.row}>
        <span className={s.date}><IcPadel size={26} /></span>
        <strong className={s.info}>Padel</strong>
        <IcChevronRight size={18} />
      </Link>
    </main>
  )
}

const answers = [
  'Data oficială a deschiderii nu apare în demo. În Calendar găsești datele evenimentelor fictive din 2027.',
  'În demo, plata este simulată. Nu ai nevoie de card sau de brățară și nu se retrag bani.',
  'În aplicație poți explora stațiunea Nibiru, de la Promenadă și zonele de joacă până la scenele de concerte.',
  'Nibiru este stațiunea. Festivalurile sunt evenimente pe care le poți explora în Calendar.',
  'Promenada este zona de plimbare. Venue-urile sunt spații dedicate evenimentelor, precum Nibiru Arena și Berăria Nibiru.',
]

export function Faq() {
  const { faqs } = useCatalog()
  const { id } = useParams()
  const t = useT()
  return (
    <main className={s.page}>
      <Heading title={t('faq')} />
      {faqs.map((q, i) => (
        <details className={s.question} key={q} name="faq" open={String(i) === id}>
          <summary>{q}<IcChevronDown size={20} /></summary>
          <p>{answers[i] ?? t('soon')}</p>
        </details>
      ))}
    </main>
  )
}
