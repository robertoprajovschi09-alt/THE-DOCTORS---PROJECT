import { useState } from 'react'
import { IcBell as Bell, IcCart as ShoppingCart, IcUser as User, IcSearch as Search, IcZap as Zap, IcCalendar as CalendarDays, IcInfo as Info, IcMic as Mic, IcChevronDown as ChevronDown, IcChevronRight as ChevronRight, IcArrowRight as ArrowRight, IcPadel, Logo } from '../ui/icons'
import { Button } from '../ui/Button'
import { Poster } from '../ui/Poster'
import { festivals, beerEvents, actions, locations, faqs } from './homeData'
import s from './Home.module.css'

const icons = { zap: Zap, calendar: CalendarDays, info: Info, mic: Mic }
// rata din aplicație: (preț − 10) × ~1.102 / 9  (539 → 64.77, 469 → 56.21)
const rate = (price: number) => ((price - 10) * 1.102 / 9).toFixed(2)

export default function Home() {
  const [allBeer, setAllBeer] = useState(false)

  return (
    <div className={s.page}>
      <header className={s.header}>
        <Logo />
        <label className={s.search}>
          <Search size={17} />
          <input placeholder="Caută festival, artist,..." />
        </label>
        <button className={s.iconBtn} aria-label="Notificări"><Bell size={17} fill="currentColor" /></button>
        <button className={s.iconBtn} aria-label="Coș"><ShoppingCart size={17} /></button>
        <button className={s.iconBtn} aria-label="Profil"><User size={17} /></button>
      </header>

      <section className={s.section}>
        <h1 className={s.h1}><span className={s.pinkText}>Festivaluri</span> 2027</h1>
        <p className={s.lead}>Cumperi din timp, prinzi cel mai bun preț! Plătești 10 lei acum și blochezi prețul, restul în rate lunare.</p>
        {festivals.map(f => (
          <article key={f.id} className={s.festCard}>
            <div className={s.festTop}>
              <Poster title={f.name} hue={f.hue} className={s.festPoster} />
              <div>
                <h3 className={s.festName}>{f.name}</h3>
                <p className={s.festMeta}>{f.dates} · Nibiru Arena</p>
              </div>
            </div>
            <div className={s.priceRow}>
              <div>
                <div className={s.price}>{f.price} RON</div>
                <div className={s.priceLabel}>Preț întreg</div>
              </div>
              <div>
                <div className={s.rateLabel}>În rate</div>
                <div className={s.ratePrice}>10 RON acum</div>
                <div className={s.rateNote}>apoi 9 rate de {rate(f.price)} RON/ lună</div>
              </div>
            </div>
            <Button>Cumpără bilet</Button>
          </article>
        ))}
      </section>

      <section className={s.section}>
        <h2 className={s.caps}>Evenimente Berăria Nibiru</h2>
        <div className={s.grid}>
          {(allBeer ? beerEvents : beerEvents.slice(0, 4)).map(e => (
            <article key={e.id} className={s.beerCard}>
              <Poster title={e.artist} hue={e.hue} className={s.beerPoster} />
              <div className={s.beerBody}>
                <h3>{e.artist} @ Berăria Nibiru</h3>
                <p>{e.date}</p>
                <strong>de la 79 RON</strong>
              </div>
            </article>
          ))}
        </div>
        {!allBeer && (
          <button className={s.moreBtn} onClick={() => setAllBeer(true)}>Vezi toate <ChevronDown size={14} /></button>
        )}
      </section>

      <section className={s.section}>
        <div className={s.notice}>
          <h3>Am scos limita de vârstă la evenimentele Nibiru!*</h3>
          <p className={s.small}>*cu excepția Beach, Please! Party</p>
          <p>În continuare, minorii sub 15 ani trebuie să fie însoțiți de părinte sau tutore legal.</p>
        </div>
        {actions.map(a => {
          const Icon = icons[a.icon]
          return (
            <article key={a.id} className={s.action} style={{ borderColor: `var(--${a.color})` }}>
              <div className={s.actionHead}>
                <h3>{a.title}</h3>
                <span className={s.actionIcon} style={{ color: `var(--${a.color})`, borderColor: `var(--${a.color})` }}><Icon size={20} /></span>
              </div>
              <p>{a.text}</p>
              <Button color={a.color} size="sm" arrow>{a.cta}</Button>
            </article>
          )
        })}
      </section>

      <section className={s.section}>
        <h2 className={s.h2}>Vendorul zilei</h2>
        <Poster title="Vendorul zilei · ofertă demo" hue={0} className={s.banner} />
      </section>

      <section className={s.section}>
        <div className={s.rowHead}>
          <h2 className={s.h2}>Locațiile Nibiru</h2>
          <a className={s.seeAll} href="#/locations">Vezi toate <ArrowRight size={13} /></a>
        </div>
        <div className={s.grid}>
          {locations.map(l => (
            <a key={l.id} href={`#/locations/${l.id}`} className={`${s.locCard} ${l.wide ? s.wide : ''}`}>
              <Poster title="" hue={l.hue} className={s.locImg} />
              <div className={s.locBody}><h3>{l.name}</h3><p>{l.sub}</p></div>
            </a>
          ))}
        </div>
      </section>

      <section className={s.section}>
        <h2 className={s.h2Big}>Programează activitățile tale în Nibiru</h2>
        <p className={s.lead}>Rezervă-ți locul înainte să ajungi.</p>
        <button className={s.padel}><IcPadel size={30} />Padel</button>
      </section>

      <section className={s.section}>
        <div className={s.rowHead}>
          <h2 className={s.h2Big}>Întrebări frecvente</h2>
          <a className={s.seeAll} href="#/faq">Vezi toate <ArrowRight size={13} /></a>
        </div>
        <p className={s.lead}>Raspunsuri rapide la cele mai comune intrebari.</p>
        <ul className={s.faq}>
          {faqs.map(q => <li key={q}><span>{q}</span><ChevronRight size={14} /></li>)}
        </ul>
      </section>
    </div>
  )
}
