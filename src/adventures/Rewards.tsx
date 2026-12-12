import { Link } from 'react-router'
import { usePassport, type Progress } from '../passport/progress'
import { XP_PER_LEVEL, rewardsFor } from './quests'
import s from './Adventures.module.css'

export function Rewards({ level }: { level: number }) {
  const rewards = rewardsFor(level)
  if (!rewards.length) return null
  return (
    <section className={s.section}>
      <div className={s.secHead}><h3>Recompensele tale</h3></div>
      {rewards.map((reward, i) => (
        <div key={reward} className={s.voucher}>
          <div>
            <small>Voucher · nivel {i + 2}</small>
            <strong>{reward}</strong>
          </div>
          <span className={s.mono}>DEMO</span>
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
      {progress.level > 1 ? <Rewards level={progress.level} />
        : <p className={s.lead}>La nivelul 2 deblochezi primul voucher. Mai ai nevoie de {XP_PER_LEVEL - progress.xp} XP.</p>}
      <Link to="/adventures" className={s.retry}>Vezi misiunile</Link>
      <p className={s.demoNote}>Voucherele de test nu pot fi folosite la comercianți.</p>
    </div>
  )
}

export function PassportBand({ progress, fromVouchers = false }: { progress: Progress; fromVouchers?: boolean }) {
  const { level, xp, coins, stamps } = progress
  return (
    <Link to="/pasaport" state={{ fromQuests: !fromVouchers, fromVouchers }} className={s.band} aria-label={`Vezi pașaportul, nivel ${level}, ${xp} XP, ${coins} monede`}>
      <div className={s.level}>
        <small>Nivel</small>
        <strong>{level}</strong>
      </div>
      <div className={s.xp}>
        <div className={s.xpTop}>
          <span>Pașaportul tău ↗</span>
          <span className={s.mono}>{xp} XP</span>
        </div>
        <div className={s.bar} aria-label={`Următorul nivel la ${level * XP_PER_LEVEL} XP`}>
          <i style={{ width: `${100 * (xp % XP_PER_LEVEL) / XP_PER_LEVEL}%` }} />
        </div>
        <div className={s.xpBottom}>
          <span><b className={s.coin}>N</b>{coins} monede</span>
          <span>{stamps.length} {stamps.length === 1 ? 'ștampilă' : 'ștampile'}</span>
        </div>
      </div>
    </Link>
  )
}
