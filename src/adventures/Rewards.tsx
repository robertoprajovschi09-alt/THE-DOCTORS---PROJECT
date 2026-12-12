import { lazy, Suspense } from 'react'
import { Link } from 'react-router'
import { ArrowUpRight, ChevronRight, Gift } from 'lucide-react'
import { usePrefs } from '../ui/prefs'
import { usePassport } from '../passport/progress'
import type { Progress } from '../passport/types'
import { LEVELS, QUEST_XP, rankOf, type QuestId } from '../passport/rules'
import s from './Rewards.module.css'

const PurchaseList = lazy(() => import('../shop/Shop').then(module => ({ default: module.PurchaseList })))
const legacy = new Set<QuestId>(['luno', 'roata', 'hype', 'parola', 'quiz'])
const rewards = ['Limonadă gratis la Luno', 'Tură gratis cu roata panoramică', 'Intrare gratis la Hype Play', 'Shot de espresso la Berărie']

export function Rewards({ progress, fromVouchers = false }: { progress: Progress; fromVouchers?: boolean }) {
  const en = usePrefs().lang === 'en'
  const { level, stamps: completions, purchases } = progress
  // The retired demo unlocked the level 3 voucher at 200 XP.
  const oldXp = completions.reduce((total, { id }) => total + (legacy.has(id) || id === 'promenada' ? QUEST_XP[id] : 0), 0)
  const unlocked = rewards.slice(0, Math.max(level - 1, oldXp >= 200 ? 2 : 0))
  const bunzo = !fromVouchers && completions.some(entry => entry.id === 'taste') && !purchases.some(item => item.id === 'bunzo')
  const ticket = !fromVouchers && completions.some(entry => entry.id === 'worlds')
  if (!unlocked.length && !bunzo && !ticket) return null
  return (
    <section className={s.list}>
      <h3>{en ? 'Your rewards' : 'Recompensele tale'}</h3>
      {!fromVouchers && level >= 5 && !purchases.some(item => item.id === 'vip5') && <Link className={s.perk} to="/shop?item=vip5">
        <span><small>Nivel 5 · Cadou gratuit</small>Acces VIP Nibiru Arena</span><Gift size={20} />
      </Link>}
      {bunzo && <Link className={s.perk} to="/shop?item=bunzo">
        <span><small>Taste the World · Weekly Shop</small>−50% la următorul meniu BUNZO</span><ChevronRight size={20} />
      </Link>}
      {ticket && <Link className={s.perk} to="/shop">
        <span><small>3 Days, 3 Worlds · Demo</small>Golden Ticket · Dream Weekend</span><ChevronRight size={20} />
      </Link>}
      {unlocked.map((reward, i) => (
        <div key={reward} className={s.voucher}>
          <div>
            <small>{level < i + 2 ? (en ? 'Unlocked voucher' : 'Voucher deblocat') : 'Voucher · ' + LEVELS[i + 1].name}</small>
            <strong>{reward}</strong>
          </div>
          <span>Demo</span>
        </div>
      ))}
    </section>
  )
}

export function ProfileVouchers() {
  const { progress, error, refresh } = usePassport()
  if (error) return <div role="alert">{error} <button className={s.retry} onClick={refresh}>Reîncearcă</button></div>
  if (!progress) return <p role="status">Se verifică nivelul…</p>
  return (
    <div className={s.hub}>
      <PassportBand progress={progress} fromVouchers />
      <Suspense fallback={<p role="status">Se verifică achizițiile…</p>}>
        <PurchaseList progress={progress} />
      </Suspense>
      {progress.level > 1 ? <Rewards progress={progress} fromVouchers />
        : <p>La nivelul 2 deblochezi primul voucher. Mai ai nevoie de {LEVELS[1].xp - progress.xp} XP.</p>}
      <Link to="/adventures" className={s.retry}>Vezi misiunile</Link>
      <p className={s.note}>Voucherele de test nu pot fi folosite la comercianți.</p>
    </div>
  )
}

export function PassportBand({ progress, fromVouchers = false }: { progress: Progress; fromVouchers?: boolean }) {
  const en = usePrefs().lang === 'en'
  const { xp, coins } = progress
  const { level, name, target, percent } = rankOf(xp)
  return (
    <Link to="/pasaport" state={{ fromQuests: !fromVouchers, fromVouchers }} className={s.band}
      aria-label={en
        ? 'View passport, level ' + level + ', ' + xp + ' XP, ' + coins + ' coins, ' + name
        : 'Vezi pașaportul, nivel ' + level + ', ' + xp + ' XP, ' + coins + ' monede, ' + name}>
      <div className={s.level}>
        <small>{level === 5 ? <Gift size={14} aria-label={en ? 'Level reward' : 'Nivel cu premiu'} /> : (en ? 'Level' : 'Nivel')}</small>
        <strong>{level}</strong>
      </div>
      <div className={s.xp}>
        <div className={s.top}>
          <strong>{name} <ArrowUpRight size={14} strokeWidth={3} /></strong>
          <span>{xp} XP</span>
        </div>
        <div className={s.bar} title={target ? (en ? 'Next level at ' : 'Următorul nivel la ') + target + ' XP' : (en ? 'Max level' : 'Nivel maxim')}>
          <i style={{ width: percent + '%' }} />
        </div>
        <div className={s.bottom}>
          <span><b className={s.coin}>N</b>{coins} {en ? 'coins' : 'monede'}</span>
          <span>{en ? 'My passport' : 'Pașaportul meu'}</span>
        </div>
      </div>
    </Link>
  )
}
