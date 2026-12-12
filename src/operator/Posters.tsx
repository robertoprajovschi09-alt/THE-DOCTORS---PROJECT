import { Link } from 'react-router'
import { ArrowUpRight, Printer } from 'lucide-react'
import Code from './Code'
import s from './Operator.module.css'

export type Poster = { series: string; name: string; href: string; code: string; message: string }

export default function Posters({ items }: { items: Poster[] }) {
  // Select in the DOM before opening the native print dialog, including on iOS.
  function print(index?: number) {
    document.querySelectorAll(`.${s.poster}`).forEach((card, i) => {
      card.toggleAttribute('data-single', index === i)
    })
    if (index !== undefined) {
      window.addEventListener('afterprint', () => {
        document.querySelector(`.${s.poster}[data-single]`)?.removeAttribute('data-single')
      }, { once: true })
    }
    window.print()
  }
  return <>
    <div className={s.postIntro}>
      <div>
        <h1>Afișe cu cod QR</h1>
        <p>Un afiș la fiecare oprire. Pentru jocuri, bonuri și spectacole, <Link to="/operator">generează un cod unic</Link>.</p>
      </div>
      <button className={s.cta} onClick={() => print()}><Printer size={18} /> Tipărește toate afișele</button>
    </div>
    <div className={s.posters}>
      {items.map(({ name, series, code, href, message }, i) => (
        <article className={s.poster} key={code} data-series={series}>
          <div className={s.posterTop}>
            <strong>Nibiru</strong>
            <span className={s.eyebrow}>{series}</span>
          </div>
          <div className={s.posterBody}>
            <h2>{name}</h2>
            <p>{message}</p>
            <Code href={href} label={name} />
            <span className={s.eyebrow}>Cod manual</span>
            <b>{code}</b>
          </div>
          <div className={s.posterActions}>
            <a href={href}>Deschide <ArrowUpRight size={17} /></a>
            <button type="button" aria-label={`Tipărește · ${name}`} onClick={() => print(i)}><Printer size={16}/> Tipărește</button>
          </div>
          <div className={s.printOnly}>Pașaport Nibiru · The Doctors · Demo Hackstage</div>
        </article>
      ))}
    </div>
  </>
}
