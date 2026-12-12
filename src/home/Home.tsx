import { VisitCard } from '../visit/VisitCard'
import { useEffect, useState } from 'react'
import { IcBell as Bell, IcCart as ShoppingCart, IcUser as User, IcSearch as Search, IcZap as Zap, IcCalendar as CalendarDays, IcInfo as Info, IcMic as Mic, IcChevronDown as ChevronDown, IcChevronRight as ChevronRight, IcArrowRight as ArrowRight, IcPadel, Logo } from '../ui/icons'
import { Button } from '../ui/Button'
import { Poster } from '../ui/Poster'
import { Link, useNavigate } from 'react-router'
import { useCatalog } from './catalog'
import { CreatePassport } from '../passport/CreatePassport'
import { hasPassport } from '../passport/passportStatus'
import { activeDemo } from '../demo/session'
import { useVisit } from '../visit/profile'
import { useSelection } from '../tickets/store'
import { PlannerCard } from '../planner/Planner'
import s from './Home.module.css'

const icons = { zap: Zap, calendar: CalendarDays, info: Info, mic: Mic }
// rata din aplicație: (preț − 10) × ~1.102 / 9  (539 → 64.77, 469 → 56.21)
const rate = (price: number) => ((price - 10) * 1.102 / 9).toFixed(2)

const PROMPT_KEY = 'nibiru.passportPrompt'
const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export default function Home() {
  const { festivals, beerEvents, actions, locations, faqs } = useCatalog()
  const navigate = useNavigate()
  const { cart } = useSelection()
  const [query, setQuery] = useState('')
  const search = normalize(query.trim())
  const results = !search ? [] : [
    ...festivals.map(f => ({ title: f.name, sub: f.dates, to: '/tickets/' + f.id })),
    ...beerEvents.map(e => ({ title: e.artist, sub: e.date + ' · Berăria Nibiru', to: '/tickets/' + e.id })),
    ...locations.map(l => ({ title: l.name, sub: l.sub, to: '/map/' + l.id })),
    { title: 'Pașaportul meu', sub: 'Nibiru Adventures', to: '/pasaport' },
    { title: 'Padel', sub: 'Activități', to: '/map/padel' },
  ].filter(x => normalize(x.title + ' ' + x.sub).includes(search))

  const [allBeer, setAllBeer] = useState(false)
  // După update: cine are deja cont (vizită sau profil salvat) dar nu are pașaport îl creează dintr-un pop-up, o dată pe sesiune.
  const visit = useVisit()
  const [passport, setPassport] = useState(hasPassport)
  const [creating, setCreating] = useState(false)
  const [fromUpdate, setFromUpdate] = useState(false)
  useEffect(() => {
    const account = !!visit || !!localStorage.getItem('nibiru.prefs')
    if (activeDemo || passport || !account || sessionStorage.getItem(PROMPT_KEY)) return
    const t = setTimeout(() => { setFromUpdate(true); setCreating(true) }, 700)
    return () => clearTimeout(t)
  }, [visit, passport])
  const closeCreator = () => {
    sessionStorage.setItem(PROMPT_KEY, '1')
    setCreating(false)
    setFromUpdate(false)
    setPassport(hasPassport())
  }

  return (
    <div className={s.page}>
      <header className={s.header}>
        <Logo />
        <label className={s.search}>
          <Search size={17} />
          <input type="search" aria-label="Caută" placeholder="Caută un artist…"
            value={query} onChange={e => setQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && results.length) navigate(results[0].to)
              if (e.key === 'Escape') setQuery('')
            }} />
        </label>
        <button className={s.iconBtn} aria-label="Notificări" onClick={() => navigate('/profile/notifications')}><Bell size={17} fill="currentColor" /></button>
        <button className={s.iconBtn} aria-label="Coș" onClick={() => navigate('/cart')}><ShoppingCart size={17} />{cart.length > 0 && <span className={s.count}>{cart.length}</span>}</button>
        <button className={s.iconBtn} aria-label="Profil" onClick={() => navigate('/profile')}><User size={17} /></button>
      </header>

      {search ? (
        <main className={s.section}>
          <div className={s.rowHead}>
            <h1 className={s.h1}>Rezultate</h1>
            <button type="button" className={s.clear} onClick={() => setQuery('')}>Închide</button>
          </div>
          {!results.length && <p className={s.lead}>Nu am găsit rezultate. Încearcă alt nume.</p>}
          {results.map(r => <Link className={s.result} key={r.to} to={r.to}>
            <span>{r.title}<small>{r.sub}</small></span><ChevronRight size={17} />
          </Link>)}
        </main>
      ) : <main>
      <PlannerCard />
      <section className={s.section}>
        <div className={s.rowHead}>
          <h1 className={s.h1}><span className={s.pinkText}>Festivaluri</span> 2027</h1>
          <span className={s.demo}>DEMO</span>
        </div>
        <p className={s.lead}>Explorează festivalurile și încearcă o comandă de test. Evenimentele și prețurile sunt fictive.</p>
        {festivals.map(f => (
          <article key={f.id} className={s.festCard}>
            <div className={s.festTop}>
              <Poster title={f.name} hue={f.hue} src={f.img} className={s.festPoster} />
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
                <div className={s.rateNote}>apoi 9 rate de {rate(f.price)} RON/lună</div>
              </div>
            </div>
            <Button onClick={() => navigate('/tickets/' + f.id)}>Cumpără bilet</Button>
          </article>
        ))}
      </section>

      {(visit || activeDemo) && <VisitCard />}
      <section className={s.section}>
        <h2 className={s.caps}>Artiști NIBIRU 2027</h2>
        <div className={s.grid}>
          {(allBeer ? beerEvents : beerEvents.slice(0, 4)).map(e => (
            <Link key={e.id} to={'/tickets/' + e.id} className={s.beerCard}>
              <Poster title={e.artist} hue={e.hue} src={e.img} className={s.beerPoster} />
              <div className={s.beerBody}>
                <h3>{e.artist}</h3>
                <p>{e.date}</p>
                <strong>de la 79 RON</strong>
              </div>
            </Link>
          ))}
        </div>
        {!allBeer && (
          <button className={s.moreBtn} onClick={() => setAllBeer(true)}>Vezi toate <ChevronDown size={14} /></button>
        )}
      </section>

      <section className={s.section}>
        <div className={s.notice}>
          <h3>Pașaportul tău Nibiru</h3>
          <p className={s.small}>Demo The Doctors · Hackstage 2026</p>
          <p>Alege muzica, mâncarea și activitățile preferate. Descoperă apoi pagina cu ștampile.</p>
          {passport || activeDemo
            ? <Link className={s.passport} to="/pasaport">Vezi pașaportul <ArrowRight size={15} /></Link>
            : <button className={s.passport} onClick={() => setCreating(true)}>Creează pașaportul <ArrowRight size={15} /></button>}
          {creating && <CreatePassport fromUpdate={fromUpdate} onClose={closeCreator} />}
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
              <Button color={a.color} size="sm" arrow onClick={() => navigate(a.id === 'azi' || a.id === 'anyday' ? '/map/promenada' : '/calendar')}>{a.cta}</Button>
            </article>
          )
        })}
      </section>

      <section className={s.section}>
        <h2 className={s.h2}>Vendorul zilei</h2>
        <article className={s.vendor}>
          <img src="/media/vendor-bunzo.webp" alt="Bunzo: al doilea burger -50%, Big Bunzo + Bunzo Chicken la 34 lei în loc de 45 lei" loading="lazy" />
          <div className={s.vendorBody}>
            <span className={s.demo}>Ofertă demo</span>
            <h3>Bunzo · al doilea burger -50%</h3>
            <p>Big Bunzo + Bunzo Chicken: <s>45 lei</s> <strong>34 lei</strong>, doar azi, pe Promenadă.</p>
          </div>
        </article>
      </section>

      <section className={s.section}>
        <div className={s.rowHead}>
          <h2 className={s.h2}>Locațiile Nibiru</h2>
          <a className={s.seeAll} href="#/map">Vezi toate <ArrowRight size={13} /></a>
        </div>
        <div className={s.grid}>
          {locations.map(l => (
            <a key={l.id} href={`#/map/${l.id}`} className={`${s.locCard} ${l.wide ? s.wide : ''}`}>
              <Poster title={l.name} hue={l.hue} src={l.img} className={s.locImg} />
              <div className={s.locBody}><h3>{l.name}</h3><p>{l.sub}</p></div>
            </a>
          ))}
        </div>
      </section>

      <section className={s.section}>
        <h2 className={s.h2Big}>Programează activitățile tale în Nibiru</h2>
        <p className={s.lead}>Rezervă-ți locul înainte să ajungi.</p>
        <button className={s.padel} onClick={() => navigate('/map/padel')}><IcPadel size={30} />Padel</button>
      </section>

      <section className={s.section}>
        <div className={s.rowHead}>
          <h2 className={s.h2Big}>Întrebări frecvente</h2>
          <a className={s.seeAll} href="#/faq">Vezi toate <ArrowRight size={13} /></a>
        </div>
        <p className={s.lead}>Răspunsuri rapide la cele mai comune întrebări.</p>
        <ul className={s.faq}>
          {faqs.map((q, i) => <li key={q}><Link to={'/faq/' + i}><span>{q}</span><ChevronRight size={14} /></Link></li>)}
        </ul>
      </section>
      <section className={s.section}>
        <Link className={s.business} to="/ads">
          <span>
            <small>Pentru restaurante și standuri</small>
            <strong>NIBIRU Ads</strong>
            <em>Apari în recomandările din Planificator la oamenii cărora le place ce vinzi.</em>
          </span>
          <ArrowRight size={18} />
        </Link>
      </section>
      </main>}
    </div>
  )
}
