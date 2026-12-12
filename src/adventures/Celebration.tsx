import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { createPortal } from 'react-dom'
import { coinsFor, levelOf, rankOf } from '../passport/rules'
import { usePrefs } from '../ui/prefs'
import { completionDate, type Win } from './quests'
import { QuestArt } from './QuestArt'
import { Wordmark } from '../map/FestivalMap'
import s from './Celebration.module.css'

// One clock keeps both counters and the variable-length level bar in sync.
function useProgress(win: Win) {
  const [ratio, setRatio] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const start = performance.now() + 680
    let frame = 0
    const tick = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / 1050))
      setRatio(1 - (1 - t) ** 3)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [win])
  return ratio
}

const pieces = Array.from({ length: 42 }, (_, i) => ({
  '--x': (i * 43 % 100) + 'vw',
  '--dx': ((i * 17 % 31) - 15) + 'vw',
  '--d': (0.32 + (i % 9) * 0.08) + 's',
  '--t': (1.45 + (i % 7) * 0.18) + 's',
  '--rot': ((i % 2 ? -1 : 1) * (290 + i * 17)) + 'deg',
  background: ['#000', '#fff', 'var(--pink)', 'var(--yellow)', 'var(--blue)', 'var(--purple)'][i % 6],
  borderRadius: i % 4 === 0 ? '50%' : '1px',
})) as CSSProperties[]

type CelebrationProps = { win: Win; onNext: () => void; hasNext?: boolean }

export function Celebration(props: CelebrationProps) {
  return <Award key={props.win.quest.id} {...props} />
}

function Award({ win, onNext, hasNext }: CelebrationProps) {
  const en = usePrefs().lang === 'en'
  const { quest: q, fromXp, toXp } = win
  const dialog = useRef<HTMLDialogElement>(null)
  const ratio = useProgress(win)
  const earned = toXp - fromXp
  const total = fromXp + Math.round(earned * ratio)
  const { level, name, percent, target } = rankOf(total)
  const levelUp = levelOf(toXp) > levelOf(fromXp)
  useEffect(() => {
    const node = dialog.current!
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    node.showModal()
    node.focus({ preventScroll: true })
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) navigator.vibrate?.([40, 60, 90])
    return () => {
      node.close()
      document.body.style.overflow = overflow
    }
  }, [])

  const perk = q.id === 'taste' ? { to: '/shop?item=bunzo', text: en ? '50% off your next BUNZO meal' : '−50% la următorul meniu BUNZO' }
    : q.id === 'worlds' ? { to: '/shop', text: 'Golden Ticket · Dream Weekend' }
    : levelUp ? { to: '/profile/vouchers', text: en ? 'View level vouchers' : 'Vezi voucherele de nivel' } : null

  return createPortal(
    <dialog ref={dialog} className={s.wrap} style={{ '--c': `var(--${q.color})` } as CSSProperties}
      onCancel={e => { e.preventDefault(); onNext() }} aria-label={en ? 'Quest completed' : 'Quest reușit'}>
      <div className={s.confetti} aria-hidden="true">
        {pieces.map((style, i) => <i key={i} style={style} />)}
      </div>
      <div className={s.content}>
        <div className={s.brand}><Wordmark/></div>
        <div className={s.scene} aria-hidden="true">
          <div className={s.orbit}><i/><i/></div>
          <div className={s.art}><QuestArt level={q.level}/></div>
          <div className={s.burst}>
            {Array.from({length:14},(_,i)=><i key={i} style={{'--angle':(i*360/14)+'deg'} as CSSProperties}/>)}
          </div>
        </div>
        <p className={s.kicker}>{en ? 'Quest completed' : 'Misiune finalizată'} · {completionDate(win.earnedAt, en)}</p>
        <h2 className={s.head}>{q.title}</h2>
        <div className={s.stats} data-finished={ratio===1}>
          <div><strong>+{Math.round(earned * ratio)}</strong><span>XP</span></div>
          <div><strong>+{Math.round(coinsFor(earned) * ratio)}</strong><span>{en ? 'coins' : 'monede'}</span></div>
        </div>
        <div className={s.levelRow}>
          <span key={level} className={s.levelPop}>{en ? 'Level' : 'Nivel'} {level} · {name}</span>
          <span>{target ? `${total}/${target} XP` : `${total} XP`}</span>
        </div>
        <div className={s.bar}><i style={{ width: percent + '%' }} /></div>
        {perk && !hasNext && (
          <Link className={s.reward} to={perk.to}>
            <small>{en ? (levelUp ? 'New level' : 'Reward unlocked') : (levelUp ? 'Nivel nou' : 'Recompensă deblocată')} · Demo</small>
            <strong>{perk.text}&nbsp;↗</strong>
          </Link>
        )}
        <div className={s.actions}>
          {!hasNext && <Link to="/pasaport" state={{ fromQuests: true }} className={s.passport}>{en ? 'View passport' : 'Vezi pașaportul'}</Link>}
          <button className={s.next} onClick={onNext}>{en ? (hasNext ? 'Next reward' : 'Continue') : (hasNext ? 'Următoarea recompensă' : 'Continuă')}</button>
        </div>
      </div>
    </dialog>,
    document.body,
  )
}
