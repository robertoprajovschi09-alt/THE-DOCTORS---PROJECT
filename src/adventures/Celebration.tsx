import { useEffect, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { coinsFor } from '../passport/rules'
import { createPortal } from 'react-dom'
import { XP_PER_LEVEL, levelOf, stampDate, type Win } from './quests'
import s from './Celebration.module.css'

const COLORS = ['#000', '#fff', 'var(--pink)', 'var(--yellow)', 'var(--blue)', 'var(--purple)']

/** Numără de la `from` la `to` după `delay` ms. */
function useCount(from: number, to: number, delay: number, dur = 900) {
  const [v, setV] = useState(from)
  useEffect(() => {
    let raf = 0
    const id = setTimeout(() => {
      const t0 = performance.now()
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / dur)
        setV(Math.round(from + (to - from) * (1 - (1 - k) ** 3)))
        if (k < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, delay)
    return () => (clearTimeout(id), cancelAnimationFrame(raf))
  }, [from, to, delay, dur])
  return v
}

export function Celebration({ win, onNext }: { win: Win; onNext: () => void }) {
  const { quest: q, fromXp, toXp, levelUp, reward } = win
  const xp = useCount(0, q.xp, 900)
  const coins = useCount(0, coinsFor(q.xp), 1050)

  // Bara de XP: crește până la capăt, iar la nivel nou se golește și pornește iar.
  const [bar, setBar] = useState({ w: fromXp % XP_PER_LEVEL, level: levelOf(fromXp), flash: false, instant: true })
  useEffect(() => {
    const t: number[] = []
    t.push(window.setTimeout(() => setBar(b => ({ ...b, instant: false, w: levelUp ? 100 : toXp % XP_PER_LEVEL })), 1100))
    if (levelUp) {
      t.push(window.setTimeout(() => setBar({ w: 0, level: levelOf(toXp), flash: true, instant: true }), 2000))
      t.push(window.setTimeout(() => setBar(b => ({ ...b, instant: false, w: toXp % XP_PER_LEVEL })), 2080))
    }
    navigator.vibrate?.([40, 60, 90])
    return () => t.forEach(clearTimeout)
  }, [fromXp, toXp, levelUp])

  const [pieces] = useState(() =>
    Array.from({ length: 70 }, (_, i) => ({
      '--x': `${Math.random() * 100}vw`,
      '--dx': `${(Math.random() - 0.5) * 140}px`,
      '--d': `${Math.random() * 0.5 + 0.35}s`,
      '--t': `${Math.random() * 1.4 + 1.8}s`,
      '--rot': `${Math.random() * 900 - 450}deg`,
      '--w': `${Math.random() * 6 + 5}px`,
      '--h': `${Math.random() * 10 + 6}px`,
      background: COLORS[i % COLORS.length],
      borderRadius: i % 4 === 0 ? '50%' : '1px',
    })) as CSSProperties[],
  )

  // Fără scroll pe pagina din spate cât e deschisă felicitarea.
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => void (document.body.style.overflow = '')
  }, [])

  return createPortal(
    <div className={s.wrap} style={{ '--c': `var(--${q.color})` } as CSSProperties} role="dialog" aria-modal="true" aria-label="Quest reușit">
      <div className={s.flood} />
      <div className={s.confetti} aria-hidden="true">
        {pieces.map((st, i) => <i key={i} style={st} />)}
      </div>

      <div className={s.content}>
        <p className={s.kicker}>Quest bifat</p>
        <h2 className={s.head}>
          <span>Bravo,</span>
          <span>ai reușit!</span>
        </h2>

        <div className={s.stamp}>
          <small>NIBIRU · Adventures</small>
          <strong>{q.stamp}</strong>
          <small>{stampDate(win.earnedAt)}</small>
        </div>

        <div className={s.stats}>
          <div><strong>+{xp}</strong><span>XP</span></div>
          <div><strong>+{coins}</strong><span>monede</span></div>
        </div>

        <div className={s.levelRow}>
          <span key={bar.level} className={bar.flash ? s.levelPop : ''}>Nivel {bar.level}</span>
          <span>{levelUp && bar.flash ? 'Nivel nou!' : `${Math.round(bar.w)}/${XP_PER_LEVEL} XP`}</span>
        </div>
        <div className={s.bar}>
          <i style={{ width: `${bar.w}%`, transition: bar.instant ? 'none' : undefined }} />
        </div>

        {reward && (
          <div className={s.reward}>
            <small>Recompensă deblocată</small>
            <strong>{reward}</strong>
            <span>Disponibil în Profil → Vouchere · demo</span>
          </div>
        )}

        <div className={s.actions}>
          <Link to="/pasaport" state={{ fromQuests: true }} className={s.passport}>Vezi pașaportul</Link>
          <button className={s.next} onClick={onNext}>Înapoi la Adventures</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
