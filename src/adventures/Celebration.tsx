import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { AwardDialog } from './AwardDialog'
import { LevelButton } from './LevelMap'
import { ArrowRight, ArrowUpRight, BookUser, Check, ChevronRight, LockKeyhole, MapPin } from 'lucide-react'
import { coinsFor, rankOf } from '../passport/rules'
import { usePrefs } from '../ui/prefs'
import type { Checkpoint } from './scanFeedback'
import { byStation, completionDate, type Win } from './quests'
import { AwardScene, Coin, Star } from './AwardScene'
import s from './Celebration.module.css'

type CelebrationProps = { win: Win | Checkpoint; onNext: () => void; hasNext?: boolean; advance?: boolean; preview?: boolean }

// This clock only drives the displayed values. The QR response already contains
// the confirmed reward and replaying the animation never repeats the scan.
function Balance({ win, en, preview }: {win: Win; en: boolean; preview?: boolean}) {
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
    <LevelButton className={s.inspect} xp={toXp} preview={preview}>
      <span className={s.levelRow}>
        <span key={level} className={s.levelPop}>{en ? 'Level' : 'Nivel'} {level} · {name} <ChevronRight size={13}/></span>
        <span>{target ? `${total} / ${target} XP` : `${total} XP`}</span>
      </span>
      <span className={s.bar}><i style={{transform: `scaleX(${percent / 100})`}}/></span>
    </LevelButton>
  </div>
}

function StepProgress({ step, en }: {step: Checkpoint; en: boolean}) {
  const { quest, completed, station } = step
  return <div className={s.balance}>
    <div className={s.stop}>
      <strong><MapPin size={18}/>{byStation(station)?.name}</strong>
      <b>{completed} {en ? 'of' : 'din'} {quest.total}</b>
    </div>
    <div className={s.track} aria-hidden="true">
      {Array.from({length:quest.total}, (_,i)=><span key={i}>
        {i<completed && <i className={i===completed-1 ? s.arrived : undefined}/>}
      </span>)}
    </div>
    <div className={s.locked}>
      <span><LockKeyhole size={14}/>{en ? 'Quest reward' : 'La finalul questului'}</span>
      <b><Star/>{quest.xp} XP</b><b><Coin/>{coinsFor(quest.xp)}</b>
    </div>
  </div>
}

export function Celebration({ win, onNext, hasNext, advance, preview }: CelebrationProps) {
  const en = usePrefs().lang === 'en'
  const { quest: q } = win
  const [replay, setReplay] = useState(0)
  useEffect(() => {
    if (preview || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setTimeout(() => navigator.vibrate?.([25, 50, 45]), 400)
    return () => clearTimeout(timer)
  }, [q.id, preview])

  const perk = q.id === 'taste' ? { to: '/shop?item=bunzo', text: en ? '50% off your next BUNZO meal' : '−50% la următorul meniu BUNZO' }
    : q.id === 'worlds' ? { to: '/shop', text: 'Golden Ticket · Dream Weekend' }
    : null
  const partial = 'completed' in win
  const status = partial ? (en ? 'Step completed' : 'Etapă validată') : (en ? 'Quest completed' : 'Quest finalizat')

  return <AwardDialog title={status+' · '+q.title} color={q.color} preview={preview} onClose={onNext} onReplay={()=>setReplay(n=>n+1)}>
    <div className={s.act} key={q.id+':'+replay}>
      <AwardScene/>
      <div className={s.heading}>
        <p className={s.kicker} title={completionDate(win.earnedAt, en)}><Check size={18} strokeWidth={3.5}/>{status}</p>
        <h2 className={s.head}>{q.title}</h2>
      </div>
      {partial ? <StepProgress step={win} en={en}/> : <Balance win={win} en={en} preview={preview}/>}
      {!partial && perk && (hasNext ? <div className={s.reward}>
        <small>Weekly Shop · Demo</small><strong>{perk.text}</strong>
      </div> : <Link className={s.reward} to={perk.to}>
        <small>{en ? 'Reward unlocked' : 'Recompensă deblocată'} · Demo</small>
        <strong>{perk.text}</strong><ArrowUpRight size={20}/>
      </Link>)}
    </div>
    <div className={s.actions}>
      <button className={s.next} onClick={onNext}>{advance ? (en ? 'See new level' : 'Vezi nivelul nou') : en ? (hasNext ? 'Next reward' : 'Continue') : (hasNext ? 'Următoarea recompensă' : 'Continuă')}<ArrowRight size={21} strokeWidth={2.5}/></button>
      {!hasNext && <Link to="/pasaport" state={{ fromQuests: true }} className={s.passport}><BookUser size={17}/>{en ? 'View passport' : 'Vezi pașaportul'}</Link>}
    </div>
  </AwardDialog>
}
