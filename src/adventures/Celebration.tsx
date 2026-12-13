import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { createPortal } from 'react-dom'
import { ArrowRight, ArrowUpRight, BookUser, Check, RotateCcw } from 'lucide-react'
import { coinsFor, levelOf, rankOf } from '../passport/rules'
import { usePrefs } from '../ui/prefs'
import { completionDate, type Win } from './quests'
import { AwardScene, Coin, Star } from './AwardScene'
import { Wordmark } from '../map/FestivalMap'
import s from './Celebration.module.css'

type CelebrationProps = { win: Win; onNext: () => void; hasNext?: boolean; preview?: boolean }

// This clock only drives the displayed values. The QR response already contains
// the confirmed reward and replaying the animation never repeats the scan.
function Balance({ win, en }: {win: Win; en: boolean}) {
  const { fromXp, toXp } = win
  const earned = toXp - fromXp
  const [ratio, setRatio] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0)
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    if (motion.matches) return
    const start = performance.now() + 560
    let frame = 0
    const tick = (now: number) => {
      const t = motion.matches ? 1 : Math.max(0, Math.min(1, (now - start) / 1150))
      setRatio(1 - (1 - t) ** 3)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])
  const xp = Math.round(earned * ratio)
  const total = fromXp + xp
  const { level, name, percent, target } = rankOf(total)
  const currency = en ? 'Coins' : 'Monede'
  return <div className={s.balance} data-finished={ratio === 1}>
    <div className={s.stats} role="group" aria-label={`+${earned} XP, +${coinsFor(earned)} ${currency}`}>
      <div aria-hidden="true"><Star/><div><strong>+{xp}</strong><span>XP</span></div></div>
      <div aria-hidden="true"><Coin/><div><strong>+{Math.round(coinsFor(earned)*ratio)}</strong><span>{currency}</span></div></div>
    </div>
    <div className={s.levelRow}>
      <span key={level} className={s.levelPop}>{en ? 'Level' : 'Nivel'} {level} · {name}</span>
      <span>{target ? `${total} / ${target} XP` : `${total} XP`}</span>
    </div>
    <div className={s.bar}><i style={{transform: `scaleX(${percent / 100})`}}/></div>
  </div>
}

export function Celebration({ win, onNext, hasNext, preview }: CelebrationProps) {
  const en = usePrefs().lang === 'en'
  const { quest: q, fromXp, toXp } = win
  const dialog = useRef<HTMLDialogElement>(null)
  const [replay, setReplay] = useState(0)
  const levelUp = levelOf(toXp) > levelOf(fromXp)
  useEffect(() => {
    const node = dialog.current!
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    node.showModal()
    node.focus({ preventScroll: true })
    return () => {
      node.close()
      document.body.style.overflow = overflow
    }
  }, [])

  useEffect(() => {
    if (preview || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setTimeout(() => navigator.vibrate?.([25, 50, 45]), 400)
    return () => clearTimeout(timer)
  }, [q.id, preview])

  const perk = q.id === 'taste' ? { to: '/shop?item=bunzo', text: en ? '50% off your next BUNZO meal' : '−50% la următorul meniu BUNZO' }
    : q.id === 'worlds' ? { to: '/shop', text: 'Golden Ticket · Dream Weekend' }
    : levelUp ? { to: '/profile/vouchers', text: en ? 'View level vouchers' : 'Vezi voucherele de nivel' } : null
  const repeat = en ? 'Replay animation' : 'Reia animația'
  const status = en ? 'Quest completed' : 'Quest finalizat'

  return createPortal(
    <dialog ref={dialog} className={s.wrap} style={{ '--c': `var(--${q.color})` } as CSSProperties}
      onCancel={e => { e.preventDefault(); onNext() }} aria-label={status + ' · ' + q.title}>
      <div className={s.sky} aria-hidden="true"/>
      <div className={s.viewport}><div className={s.content}>
        <div className={s.brand}>
          {preview && <small>Demo</small>}
          <Wordmark/>
          <button type="button" onClick={()=>setReplay(n=>n+1)} aria-label={repeat} title={repeat}><RotateCcw size={19}/></button>
        </div>
        <div className={s.act} key={q.id+':'+replay}>
          <AwardScene/>
          <div className={s.heading}>
            <p className={s.kicker} title={completionDate(win.earnedAt, en)}><Check size={18} strokeWidth={3.5}/>{status}</p>
            <h2 className={s.head}>{q.title}</h2>
          </div>
          <Balance win={win} en={en}/>
          {perk && !hasNext && (
            <Link className={s.reward} to={perk.to}>
              <small>{en ? (levelUp ? 'New level' : 'Reward unlocked') : (levelUp ? 'Nivel nou' : 'Recompensă deblocată')} · Demo</small>
              <strong>{perk.text}</strong><ArrowUpRight size={20}/>
            </Link>
          )}
        </div>
        <div className={s.actions}>
          <button className={s.next} onClick={onNext}>{en ? (hasNext ? 'Next reward' : 'Continue') : (hasNext ? 'Următoarea recompensă' : 'Continuă')}<ArrowRight size={21} strokeWidth={2.5}/></button>
          {!hasNext && <Link to="/pasaport" state={{ fromQuests: true }} className={s.passport}><BookUser size={17}/>{en ? 'View passport' : 'Vezi pașaportul'}</Link>}
        </div>
      </div></div>
    </dialog>,
    document.body,
  )
}
