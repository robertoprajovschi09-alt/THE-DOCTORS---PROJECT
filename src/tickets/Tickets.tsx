import { Link, useNavigate, useParams } from 'react-router'
import { useCatalog } from '../home/catalog'
import { Button } from '../ui/Button'
import { IcChevronLeft, IcTicket } from '../ui/icons'
import { Poster } from '../ui/Poster'
import { useT } from '../ui/prefs'
import { addToCart, confirmDemo, removeFromCart, useSelection } from './store'
import s from './Tickets.module.css'

export default function Tickets({ basket = false }: { basket?: boolean }) {
  const { festivals, beerEvents } = useCatalog()
  const { id } = useParams()
  const { cart, tickets } = useSelection()
  const navigate = useNavigate()
  const t = useT()
  const events = [
    ...festivals.map(f => ({ ...f, venue: 'Nibiru Arena' })),
    ...beerEvents.map(e => ({ ...e, name: e.artist, dates: e.date + ' 2027', price: 79, venue: 'Berăria Nibiru' })),
  ]
  const detail = events.find(e => e.id === id)
  const list = events.filter(e => (basket ? cart : tickets).includes(e.id))
  const total = list.reduce((sum, e) => sum + e.price, 0)
  const hasTicket = detail && tickets.includes(detail.id)
  const inCart = detail && cart.includes(detail.id)

  return (
    <main className={s.page}>
      <Link to="/" className={s.back}><IcChevronLeft size={18} /> {t('home')}</Link>
      <h1>{detail ? detail.name : basket ? 'Coșul meu' : t('myTickets')}</h1>
      <p className={s.demo}>Demo The Doctors · Fără plăți sau bilete de acces reale.</p>
      {detail ? (
        <section className={s.ticket}>
          <div className={s.head}>
            <Poster title={detail.name} hue={detail.hue} src={detail.img} className={s.poster} />
            <div>
              <strong>{detail.venue}</strong>
              <p>{detail.dates}</p>
              <b>{detail.price} RON</b>
            </div>
          </div>
          <Button onClick={() => {
            if (!hasTicket) addToCart(detail.id)
            navigate(hasTicket ? '/tickets' : '/cart')
          }}>{hasTicket ? 'Vezi biletul demo' : inCart ? 'Vezi coșul' : 'Adaugă în coș'}</Button>
        </section>
      ) : (
        <>
          {list.map(e => (
            <article key={e.id} className={s.ticket}>
              <Link to={'/tickets/' + e.id} className={s.head}>
                <Poster title={e.name} hue={e.hue} src={e.img} className={s.poster} />
                <div>
                  <strong>{e.name}</strong>
                  <p>{e.dates} · {e.venue}</p>
                  <b>{basket ? e.price + ' RON' : 'Bilet demo'}</b>
                </div>
              </Link>
              {basket && <button className={s.remove} onClick={() => removeFromCart(e.id)}>Elimină din coș</button>}
            </article>
          ))}
          {!list.length && (
            <div className={s.empty}>
              <IcTicket size={36} />
              <h2>{basket ? 'Coșul tău este gol' : t('noTicket')}</h2>
            </div>
          )}
          {basket && list.length > 0 && (
            <>
              <h2 className={s.total}>Total <span>{total} RON</span></h2>
              <Button onClick={() => { confirmDemo(); navigate('/tickets', { replace: true }) }}>Simulează comanda</Button>
            </>
          )}
          <Link className={s.explore} to="/calendar">{t('explore')}</Link>
        </>
      )}
    </main>
  )
}
