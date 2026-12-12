import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import type { Win } from './quests'
import s from './Milestone.module.css'

const COLORS = ['var(--yellow)', 'var(--pink)', 'var(--blue)', 'var(--purple)', '#fff']

/** Artificii: câte un „buchet” de particule care pleacă radial din (x, y). */
function burst(n: number, x: number, y: number, delay: number) {
  return Array.from({ length: n }, (_, i) => ({
    '--a': `${(360 / n) * i + Math.random() * 8}deg`,
    '--r': `${90 + Math.random() * 90}px`,
    '--x': `${x}%`,
    '--y': `${y}%`,
    '--d': `${delay + Math.random() * 0.08}s`,
    background: COLORS[i % COLORS.length],
  })) as CSSProperties[]
}

/** Felicitarea de la nivelurile 5, 10, 15: mai lungă, cu cadou de deschis. */
export function Milestone({ win, onClose }: { win: Win; onClose: () => void }) {
  const level = win.milestone!
  const [opened, setOpened] = useState(false)
  const [sparks] = useState(() => [...burst(28, 50, 34, 0.9), ...burst(22, 22, 20, 1.35), ...burst(22, 78, 24, 1.7)])
  const [stars] = useState(() =>
    Array.from({ length: 50 }, () => ({ left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`, '--t': `${1.5 + Math.random() * 2.5}s`, '--s': `${1 + Math.random() * 2}px` }) as CSSProperties),
  )
  const [rain] = useState(() =>
    Array.from({ length: 60 }, (_, i) => ({
      left: `${Math.random() * 100}%`,
      background: COLORS[i % COLORS.length],
      '--d': `${Math.random() * 0.6}s`,
      '--t': `${1.8 + Math.random() * 1.4}s`,
      '--dx': `${(Math.random() - 0.5) * 120}px`,
      '--rot': `${Math.random() * 720 - 360}deg`,
    }) as CSSProperties),
  )

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    navigator.vibrate?.([60, 80, 60, 80, 160])
    return () => void (document.body.style.overflow = '')
  }, [])

  const open = () => {
    setOpened(true)
    navigator.vibrate?.([30, 40, 120])
  }

  return createPortal(
    <div className={`${s.wrap} ${opened ? s.isOpen : ''}`} role="dialog" aria-modal="true" aria-label={`Nivelul ${level} atins`}>
      <div className={s.stars} aria-hidden="true">{stars.map((st, i) => <i key={i} style={st} />)}</div>
      <div className={s.rays} aria-hidden="true" />
      <div className={s.waves} aria-hidden="true"><i /><i /><i /></div>
      <div className={s.sparks} aria-hidden="true">{sparks.map((st, i) => <i key={i} style={st} />)}</div>
      {opened && <div className={s.rain} aria-hidden="true">{rain.map((st, i) => <i key={i} style={st} />)}</div>}

      <div className={s.content}>
        <div className={s.badge}>
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r="92" className={s.track} />
            <circle cx="100" cy="100" r="92" className={s.progress} />
            <ellipse cx="100" cy="100" rx="98" ry="26" transform="rotate(-18 100 100)" className={s.orbit} />
          </svg>
          <strong>{level}</strong>
        </div>

        <p className={s.kicker}>{win.quest.title} · +{win.quest.xp} XP</p>
        <h2 className={s.title} aria-label={`Nivelul ${level}`}>
          {`NIVELUL ${level}`.split('').map((ch, i) => <span key={i} style={{ '--i': i } as CSSProperties}>{ch === ' ' ? ' ' : ch}</span>)}
        </h2>
        <p className={s.sub}>La fiecare 5 niveluri primești o recompensă gratuită.</p>

        <div className={s.giftZone}>
          {!opened ? (
            <button className={s.gift} onClick={open} aria-label="Deschide cadoul">
              <span className={s.lid}><i /></span>
              <span className={s.box}><i /></span>
            </button>
          ) : (
            <div className={s.reward}>
              <div className={s.beam} aria-hidden="true" />
              <div className={s.card}>
                <small>Recompensă gratuită · {win.reward?.source}</small>
                <strong>{win.reward?.title}</strong>
                <span className={s.code}>{win.reward?.code}</span>
                <p>Salvată în Recompensele tale. Arată codul la intrare.</p>
              </div>
            </div>
          )}
        </div>

        {!opened ? (
          <button className={s.cta} onClick={open}>Deschide cadoul</button>
        ) : (
          <button className={s.cta} onClick={onClose}>Super, mergem mai departe</button>
        )}
      </div>
    </div>,
    document.body,
  )
}
