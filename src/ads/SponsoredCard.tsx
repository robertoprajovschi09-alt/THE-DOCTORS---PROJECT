import { IcPin } from '../ui/icons'
import { RESTAURANT, type Campaign } from './adsData'
import s from './SponsoredCard.module.css'

/** Recomandarea sponsorizată, așa cum apare în Planificator (folosită și ca previzualizare în portal). */
export function SponsoredCard({ campaign, matched, onAdd, added }: { campaign: Pick<Campaign, 'offer'>; matched: string[]; onAdd?: () => void; added?: boolean }) {
  return (
    <div className={s.card}>
      <img src={RESTAURANT.img} alt="" />
      <div className={s.body}>
        <span className={s.tag}>Sponsorizat</span>
        <strong>{RESTAURANT.name}</strong>
        <span className={s.offer}>{campaign.offer.title || 'Oferta ta'}</span>
        <small><IcPin size={11} />{RESTAURANT.zone} · zonă liniștită</small>
        {matched.length > 0 && <small className={s.why}>Se potrivește cu: {matched.join(', ')}</small>}
        {onAdd && <button className={s.add} onClick={onAdd} disabled={added}>{added ? 'Adăugat în plan ✓' : 'Adaugă în plan'}</button>}
      </div>
    </div>
  )
}
