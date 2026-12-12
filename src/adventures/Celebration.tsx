import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { createPortal } from 'react-dom'
import { coinsFor, levelOf, rankOf } from '../passport/rules'
import { stampDate, type Win } from './quests'
import s from './Celebration.module.css'

function Game({ station }: { station?: string }) {
  if (station === 'gaming') return (
    <g className={s.pop}>
      <path d="M37 20q-11 0-15 33q-1 16 17-2h22q18 18 17 2q-4-33-15-33Z" />
      <path d="M33 35h12m-6-6v12m19-7h1m6 5h1M50 20V12l8-5"/>
      <text x="50" y="72">Level up!</text>
    </g>
  )
  if (station === 'padel') return <>
    <g className={s.swing}>
      <path d="m33 63 12-17c-9-24 13-38 25-27s-1 34-21 30L37 66Z" />
      <path d="M51 35h.5M58 31h.5M58 40h.5M65 36h.5M65 26h.5M53 25h.5" />
    </g>
    <circle className={s.serve} cx="19" cy="21" r="6" fill="currentColor" />
  </>
  if (station === 'zip') return <>
    <path d="M12 9 88 27" />
    <g className={s.slide}>
      <path d="M50 18v12M41 38l9-8 9 9M46 35l-5 15 13 3 8-8M41 51l14 7 11-5" />
      <circle cx="39" cy="29" r="5" />
    </g>
  </>
  if (station === 'roller') return <g className={s.roll}>
    <path d="M28 15h18l4 14c2 6 26 3 26 18H27Zm23 13-7 3m14 2-6 4m13-3-6 6M28 21h16" />
    {[35,52,69].map(x => <circle key={x} cx={x} cy="57" r="6" />)}
    <path d="M11 33h9m-4 8h4" />
  </g>
  return <>
    <path d="M84 9v32M49 35l6 27h17l6-27m-25 7 17 20m5-20L57 62" />
    <g className={s.shoot}>
      <circle cx="64" cy="25" r="11" fill="var(--yellow)" />
      <path d="M54 26h20M64 15v20m-7-17q7 6 0 14m14-14q-7 6 0 14" strokeWidth="1.7" />
    </g>
    <path d="M45 35h39" strokeWidth="5" />
  </>
}

function Artwork({ win }: { win: Win }) {
  const id = win.quest.id
  return (
    <svg viewBox="0 0 100 76" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      {id === 'secret' && <>
        <g fill="#101013" strokeWidth="0">
          <path className={s.left} d="M49 37 26 23A27 27 0 0 1 49 11Z" />
          <path className={s.middle} d="M51 11A27 27 0 0 1 73 52L51 38Z" />
          <path className={s.right} d="M25 25 72 54A27 27 0 0 1 25 25" />
        </g>
        <g className={s.pop}>
          <g transform="rotate(-18 50 38)">
            <path d="M24 28C-35 47 135 55 76 28" stroke="var(--c)" strokeWidth="8" />
            <path d="M24 28C-35 47 135 55 76 28" />
          </g>
          <circle cx="80" cy="12" r="3" fill="currentColor" />
          <path d="M16 12h10M21 7v10M75 60h8m-4-4v8" />
        </g>
      </>}
      {id === 'summer' && [-1, 1, 0].map((pos, i) => (
        <g key={pos} transform={`translate(${pos * 23} ${pos === 0 ? 2 : 8}) rotate(${pos * 15} 50 38)`}>
          <g className={s.photo} style={{ animationDelay: 0.5 + i * 0.18 + 's' }}>
            <rect x="30" y="8" width="40" height="52" rx="3" fill="#fffdf3" />
            <rect x="35" y="13" width="30" height="32" fill={['var(--yellow)', 'var(--purple)', 'var(--blue)'][i]} strokeWidth="0" />
            <circle cx={43 + i * 5} cy="23" r="5" stroke="none" fill="#fffdf3" />
            <path d="M35 41 45 30l7 7 6-4 7 8v4H35Z" fill="#101013" stroke="none" />
          </g>
        </g>
      ))}
      {id === 'beat' && <Game station={win.station} />}
      {id === 'taste' && <>
        <g className={s.photo}>
          <path d="m52 20 6 41h18l5-41Zm-3 0h36m-19-1V9l11-3" fill="var(--pink)" />
          <path d="M54 32h24M58 47h18" />
        </g>
        <g className={s.pop}>
          <path d="M11 44c0-23 45-23 45 0ZM12 56h43q-1 10-10 10H22q-9 0-10-10Z" fill="#fff4dd" />
          <path d="m15 50 7 2 11-3 9 3 11-3" strokeWidth="5" />
          <path d="M23 37h.5M33 33h.5M42 37h.5" />
        </g>
      </>}
      {id === 'worlds' && <>
        <g className={s.pop} transform="rotate(-10 50 38)">
          <path d="M12 16h76v14a8 8 0 0 0 0 16v14H12V46a8 8 0 0 0 0-16Z" fill="var(--yellow)" />
          <path d="M65 16v44" strokeDasharray="2 6" />
          <path d="m38 24 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z" fill="#101013" />
        </g>
      </>}
    </svg>
  )
}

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
  const { quest: q, fromXp, toXp } = win
  const dialog = useRef<HTMLDialogElement>(null)
  const ratio = useProgress(win)
  const total = fromXp + Math.round((toXp - fromXp) * ratio)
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

  const perk = q.id === 'taste' ? { to: '/shop?item=bunzo', text: '−50% la următorul meniu BUNZO' }
    : q.id === 'worlds' ? { to: '/shop', text: 'Golden Ticket · Dream Weekend' }
    : levelUp ? { to: '/profile/vouchers', text: 'Vezi voucherele de nivel' } : null

  return createPortal(
    <dialog ref={dialog} className={s.wrap} style={{ '--c': `var(--${q.color})` } as CSSProperties}
      onCancel={e => { e.preventDefault(); onNext() }} aria-label="Quest reușit">
      <div className={s.confetti} aria-hidden="true">
        {pieces.map((style, i) => <i key={i} style={style} />)}
      </div>
      <div className={s.content}>
        <p className={s.kicker}>Quest bifat · {stampDate(win.earnedAt)}</p>
        <h2 className={s.head}>Bravo, ai reușit!</h2>
        <div className={s.stamp}>
          <small>NIBIRU</small>
          <Artwork win={win} />
          <strong>{q.title}</strong>
        </div>
        <div className={s.stats}>
          <div><strong>+{Math.round(q.xp * ratio)}</strong><span>XP</span></div>
          <div><strong>+{Math.round(coinsFor(q.xp) * ratio)}</strong><span>monede</span></div>
        </div>
        <div className={s.levelRow}>
          <span key={level} className={s.levelPop}>Nivel {level} · {name}</span>
          <span>{target ? `${total}/${target} XP` : `${total} XP`}</span>
        </div>
        <div className={s.bar}><i style={{ width: percent + '%' }} /></div>
        {perk && !hasNext && (
          <Link className={s.reward} to={perk.to}>
            <small>{levelUp ? 'Nivel nou' : 'Recompensă deblocată'} · Demo</small>
            <strong>{perk.text}&nbsp;↗</strong>
          </Link>
        )}
        <div className={s.actions}>
          {!hasNext && <Link to="/pasaport" state={{ fromQuests: true }} className={s.passport}>Vezi pașaportul</Link>}
          <button className={s.next} onClick={onNext}>{hasNext ? 'Următoarea recompensă' : 'Continuă'}</button>
        </div>
      </div>
    </dialog>,
    document.body,
  )
}
