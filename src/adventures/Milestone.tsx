import { useState } from 'react'
import { ArrowRight, ChevronsUp, Gift } from 'lucide-react'
import { sendAction, type Progress } from '../passport/progress'
import { levelsCrossed, rankOf } from '../passport/rules'
import { itemFor } from '../shop/catalog'
import { usePrefs } from '../ui/prefs'
import { AwardDialog } from './AwardDialog'
import { AwardScene, Star } from './AwardScene'
import { LevelButton, PrizeArt, PrizeName } from './LevelMap'
import s from './Celebration.module.css'
import m from './Milestone.module.css'

const gift = itemFor('vip5')!
type Props = { fromXp: number; toXp: number; onClose: () => void } & (
  | {preview: true}
  | {preview?: false; progress: Progress; apply: (progress: Progress) => void}
)

export function Milestone(props: Props) {
  const { fromXp, toXp, onClose, preview } = props
  const en = usePrefs().lang === 'en'
  const { level, name, percent, target } = rankOf(toXp)
  const unlocked = levelsCrossed(fromXp, toXp)
  const [replay, setReplay] = useState(0)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const vip = !preview && level === gift.minLevel
  const saved = vip && props.progress.purchases.find(p => p.id === gift.id)
  const canClaim = vip && !saved

  async function claim() {
    if (props.preview || pending || !canClaim) return
    setPending(true)
    setError('')
    try {
      const result = await sendAction({ action: 'buy', id: gift.id })
      if (!result.purchases.some(p => p.id === gift.id)) throw new Error('Verifică voucherul în Weekly Shop.')
      props.apply(result)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Încearcă din nou în Weekly Shop.')
    } finally { setPending(false) }
  }

  const title = (en ? 'Level ' : 'Nivelul ') + level
  return <AwardDialog title={title+' · '+name} onClose={() => {if (!pending) onClose()}}
    preview={preview} onReplay={()=>setReplay(i=>i+1)}>
    <div key={replay} className={s.act}>
      <AwardScene>
        <div className={m.halo}/>
        <div className={m.medal}>
          <i/><strong>{level}</strong><i/>
        </div>
      </AwardScene>
      <div className={s.heading}>
        <p className={s.kicker}><ChevronsUp size={19} strokeWidth={3.5}/>{en ? 'Level '+level+' unlocked' : 'Ai atins nivelul '+level}</p>
        <h2 className={s.head}>{name}</h2>
      </div>
      <div className={s.balance+' '+m.prizes}>
        {unlocked.map(n=><div key={n} className={m.gift}>
          <PrizeArt level={n}/>
          <div>
            <small>{en ? 'Reward unlocked' : 'Premiu deblocat'}{unlocked.length>1 && ' · '+n}</small>
            <strong><PrizeName level={n}/></strong>
          </div>
        </div>)}
        {saved && <p role="status">{en ? 'Saved in Vouchers' : 'Salvat în Vouchere'} · <b>{saved.code}</b></p>}
        <div className={s.levelRow}>
          <span className={m.points}><Star/>{toXp} XP</span>
          <span>{target ? (en ? (target-toXp)+' XP to level '+(level+1) : 'Încă '+(target-toXp)+' XP până la nivelul '+(level+1))
            : en ? 'Max level' : 'Nivel maxim'}</span>
        </div>
        <div className={s.bar}><i style={{transform: 'scaleX('+percent/100+')'}}/></div>
      </div>
    </div>
    <div className={s.actions}>
      {error && <span role="alert">{error}</span>}
      {canClaim && <button className={s.next} disabled={pending} onClick={claim}>
        {pending ? (en ? 'Saving…' : 'Se salvează…') : en ? 'Claim VIP access' : 'Activează accesul VIP'}<Gift size={20}/>
      </button>}
      <LevelButton xp={toXp} className={canClaim ? s.passport : s.next} preview={preview}>
        {en ? 'View level map' : 'Vezi harta nivelurilor'}<ArrowRight size={20}/>
      </LevelButton>
      <button className={s.passport} onClick={onClose} disabled={pending}>
        {canClaim ? (en ? 'Later' : 'Mai târziu') : (en ? 'Continue' : 'Continuă')}
      </button>
    </div>
  </AwardDialog>
}
