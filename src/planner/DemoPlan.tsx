import { useEffect, type CSSProperties } from 'react'
import { Link } from 'react-router'
import type { DemoPerson } from '../demo/people'
import { activeDemo, readAnswers } from '../demo/session'
import { useCatalog } from '../home/catalog'
import { usePassport } from '../passport/progress'
import { IcCheck, IcChevronRight, IcPin } from '../ui/icons'
import { buildAlternatives, groupSize, matchingArtists } from './itineraries'
import { nice } from './plan'
import { GROUPS } from '../visit/profile'
import { savePlan, type Saved } from './storage'
import { PlannerSponsored } from '../ads/PlannerSponsored'
import s from './Planner.module.css'

type Props = {
  person: DemoPerson
  saved: Saved
  dates: string
  time: string
  onDone(): void
  onEdit(): void
  onRestart(): void
}

export function DemoPlan({ person, saved, dates, time, onDone, onEdit, onRestart }: Props) {
  const { progress, error, refresh } = usePassport()
  const { beerEvents } = useCatalog()
  const { answers } = saved
  const size = groupSize(person, answers)
  const visitor = activeDemo ? { ...person, answers: readAnswers(person) } : person
  const artists = matchingArtists(answers, visitor, beerEvents)
  const options = buildAlternatives(answers, visitor, progress?.zones)
  const selected = options.find(p => p.variant === saved.variant)!
  const { avoided, total, limit, stops } = selected

  useEffect(() => {
    const timer = window.setInterval(refresh, 6000)
    return () => window.clearInterval(timer)
  }, [refresh])

  return (
    <div className={s.planBody}>
      <div className={s.planHero}>
        <p className={s.num}>{answers.group ? GROUPS[answers.group] : person.name} · 2027</p>
        <h2 className={s.planTitle}>{dates}</h2>
        <div className={s.chips}>
          <span>{time}</span>
          <span>{size === 1 ? '1 persoană' : size + ' persoane'}</span>
          <button onClick={onEdit}>Modifică</button>
        </div>
      </div>
      <div className={s.variants} role="group" aria-label="Variante de plan">
        {options.map(p => (
          <button key={p.variant} aria-pressed={p === selected}
            onClick={() => savePlan({ answers, variant: p.variant, plan: p })}>
            <strong>{p.variant}</strong>
            <span>{p.stops.length ? p.total + ' lei' : '—'}</span>
          </button>
        ))}
      </div>
      <div className={s.availability} role="status">
        {error ? <span>Disponibilitate neverificată. <button onClick={refresh}>Reîncearcă</button></span>
          : !progress ? 'Verific locurile disponibile…'
          : avoided.length ? <span><b>Traseu adaptat.</b> Am ocolit zonele închise sau aglomerate ({avoided.join(', ')}).</span>
          : <span><i /> Locuri verificate · Fără rezervare</span>}
      </div>
      <h3 className={s.subhead}>Traseu pentru {nice(answers.from)}</h3>
      {!stops.length ? <p className={s.help}>Nu am găsit opriri potrivite acum. Modifică intervalul sau bugetul și încearcă din nou.</p> : (
        <>
          <ol className={s.timeline} key={selected.variant}>
            {stops.map((st, i) => (
              <li key={st.pin} style={{ '--i': i } as CSSProperties}>
                <time>{st.time}</time>
                <span className={s.dot} />
                <div className={s.stop}>
                  <strong>{st.place}</strong>
                  <span>{st.what}</span>
                  <div className={s.stopMeta}>
                    <b>{st.cost ? st.cost + ' lei' : 'Gratuit'}</b>
                    <span>{st.duration} min</span>
                    <Link to={'/map?pin=' + st.pin + '&from=' + (stops[i - 1]?.pin ?? 'promenada')}
                      aria-label={'Traseu spre ' + st.place}><IcPin size={15} /> Hartă</Link>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <div className={s.budget}>
            <div className={s.budgetTop}>
              <span>{size > 1 ? 'Total pentru grup' : 'Total estimat'}</span>
              <strong>{total} lei{limit !== null && <small> din {limit}</small>}</strong>
            </div>
            {!!limit && <div className={s.budgetBar}><i style={{ width: (100 * total / limit) + '%' }} /></div>}
            <p className={s.help}>Orele sunt orientative. Prețurile din demo includ câte o activitate sau un produs de persoană la fiecare oprire.</p>
          </div>
        </>
      )}
      {artists.length > 0 && (
        <section>
          <h3 className={s.subhead}>În perioada vizitei</h3>
          <p className={s.help}>Berăria Nibiru · Ora concertelor încă nu apare în program. Biletele se cumpără separat.</p>
          {artists.map(event => (
            <Link key={event.id} to={'/tickets/' + event.id} className={s.event}>
              <img src={event.img} alt="" width="44" height="44" />
              <strong>{event.artist}</strong>
              <span>{event.date}</span>
              <IcChevronRight size={17} />
            </Link>
          ))}
        </section>
      )}
      <PlannerSponsored />
      {selected.tips.length > 0 && <ul className={s.tips}>
        {selected.tips.map(tip => <li key={tip}>{tip}</li>)}
      </ul>}
      <div className={s.planActions}>
        <button className={s.next} onClick={onDone}>Plan salvat <IcCheck size={18} /></button>
        <div className={s.planLinks}>
          {activeDemo && !person.variant && <button onClick={onRestart}>Reia demonstrația</button>}
          <Link to="/adventures">Deschide Quests</Link>
        </div>
      </div>
    </div>
  )
}
