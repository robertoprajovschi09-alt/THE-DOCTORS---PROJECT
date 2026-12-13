import { useId, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowUpRight, Check, LockKeyhole } from 'lucide-react'
import { LEVELS, rankOf } from '../passport/rules'
import { usePrefs } from '../ui/prefs'
import wheel from '../shop/art/wheel.svg'
import game from '../shop/art/game.svg'
import { AwardDialog } from './AwardDialog'
import { Mascot, Star } from './AwardScene'
import m from './LevelMap.module.css'

export function LevelButton({ xp, className, children, preview }: {
  xp: number; className: string; children: ReactNode; preview?: boolean
}) {
  const [open, setOpen] = useState(false)
  const en = usePrefs().lang === 'en'
  return <>
    <button type="button" className={className} aria-haspopup="dialog" aria-expanded={open}
      title={en ? 'Level map' : 'Harta nivelurilor'} onClick={() => setOpen(true)}>{children}</button>
    {open && <LevelMap xp={xp} preview={preview} onClose={() => setOpen(false)}/>}
  </>
}

function Lemonade() {
  const id = useId()
  return <svg viewBox="0 0 92 94">
    <defs>
      <linearGradient id={id}>
        <stop stopColor="#fda626"/><stop offset=".25" stopColor="#fff497"/>
        <stop offset=".7" stopColor="#ffcd38"/><stop offset="1" stopColor="#e68019"/>
      </linearGradient>
    </defs>
    <g transform="rotate(10 46 47)" strokeLinecap="round">
      <path d="M47 48L56 9H73" stroke="#fd74b9" strokeWidth="7" fill="none"/>
      <path d="M48 40L55 7H72" stroke="#ffdcee" strokeWidth="2" fill="none"/>
      <circle cx="23" cy="28" r="18" stroke="#ffb528" strokeWidth="4" fill="#fff19b"/>
      <path d="M23 13v30M8 28h30M12 17l22 22M12 39l22-22" stroke="#fffde1" strokeWidth="2"/>
      <path d="M20 31H73L66 82Q47 91 27 82Z" fill={'url(#'+id+')'} stroke="#fff8d3" strokeWidth="3"/>
      <ellipse cx="46.5" cy="31" rx="26.5" ry="5" fill="#fff2b0" stroke="#fff9dc" strokeWidth="3"/>
      <path d="M30 43l3 31" stroke="#fff" opacity=".8" strokeWidth="4"/>
      <path d="M50 41Q52 53 62 54Q52 55 50 67Q48 55 38 54Q48 53 50 41" fill="white"/>
    </g>
  </svg>
}

export function PrizeArt({ level }: {level: number}) {
  return <span aria-hidden="true" className={m.art}>
    {level === 1 ? <Mascot/> : level === 2 ? <Lemonade/> :
      level === 5 ? <span className={m.ticket}>VIP</span> : <img alt="" src={level === 3 ? wheel : game}/>}
  </span>
}

export function PrizeName({level}: {level: number}) {
  const en = usePrefs().lang === 'en'
  if (level === 1) return en ? 'NIBIRU badge' : 'Insignă NIBIRU'
  const voucher = en ? ['','Free lemonade at Luno','Free Ferris wheel ride','Free entry to Hype Play','Espresso at Berărie'][level-1]
    : LEVELS[level-1].voucher
  return level === 5 ? <>VIP Nibiru Arena + {voucher}</> : voucher
}

// The curves and the tappable stops share the same coordinates.
const wide = [[10,65],[30,40],[50,62],[70,39],[90,59]]
const narrow = [[25,86],[75,69],[25,52],[75,35],[25,18]]
function Track({mobile, level, percent}: {mobile?: boolean; level:number; percent:number}) {
  const points = mobile ? narrow : wide
  return <svg className={mobile ? m.narrow : m.wide} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    {points.slice(1).map(([x,y], i) => {
      const [a,b] = points[i]
      const middle = (x+a)/2
      const d = 'M'+a+' '+b+' C'+middle+' '+b+' '+middle+' '+y+' '+x+' '+y
      const progress = level > i+1 ? 100 : level === i+1 ? percent : 0
      return <g key={i}>
        <path d={d} className={m.future} vectorEffect="non-scaling-stroke"/>
        {progress > 0 && <path d={d} className={m.trail} pathLength="100" strokeDasharray={progress+' 100'}/>}
      </g>
    })}
  </svg>
}

export function LevelMap({xp, preview, onClose}: {xp:number; preview?:boolean; onClose:()=>void}) {
  const en = usePrefs().lang === 'en'
  const { level, name, percent, target } = rankOf(xp)
  const [selected, select] = useState(level)
  const prize = LEVELS[selected-1]
  const missing = prize.xp - xp
  const label = en ? 'Level' : 'Nivel'
  const here = en ? 'You are here' : 'Ești aici'
  const title = en ? 'Level map' : 'Harta nivelurilor'
  const unlocked = missing <= 0
  return <AwardDialog title={title} preview={preview} onClose={onClose} layout={m.layout}>
    <header className={m.title}>
      <h2>{en ? 'Level ' : 'Harta '}<em>{en ? 'map' : 'nivelurilor'}</em></h2>
      <div><Star/><b>{xp} XP</b><span>·</span>{label} {level} · {name}</div>
      <p>{target ? (en ? (target-xp)+' XP to level '+(level+1) : 'Încă '+(target-xp)+' XP până la nivelul '+(level+1))
        : en ? 'You reached the highest level!' : 'Ai atins nivelul maxim!'}</p>
    </header>
    <div className={m.map}>
      <Track level={level} percent={percent}/><Track mobile level={level} percent={percent}/>
      {LEVELS.map((rank,i) => {
        const n = i+1
        const current = n === level
        const style = {'--x':wide[i][0]+'%', '--y':wide[i][1]+'%', '--mx':narrow[i][0]+'%', '--my':narrow[i][1]+'%', '--delay':i*65+'ms'} as CSSProperties
        return <button key={rank.name} type="button" className={m.stop} style={style}
          aria-label={label+' '+n+' · '+rank.name+' · '+rank.xp+' XP'+(current ? ' · '+here : '')}
          aria-current={current ? 'step' : undefined} aria-pressed={selected === n}
          data-past={n < level} onClick={()=>select(n)}>
          <span className={m.above}><PrizeArt level={n}/></span>
          <span className={m.node}>{n}
            {!current && <i>{n < level ? <Check size={12} strokeWidth={4}/> : <LockKeyhole size={11} strokeWidth={3}/>}</i>}
          </span>
          <span className={m.below}><b>{rank.name}</b>
            {current ? <strong>{here}</strong> : <small>{rank.xp} XP</small>}
          </span>
        </button>
      })}
    </div>
    <div className={m.panel} aria-live="polite">
      <PrizeArt level={selected}/>
      <div>
        <small>{label} {selected} · {prize.xp} XP</small>
        <strong><PrizeName level={selected}/></strong>
        <span>{unlocked ? <><Check size={14} strokeWidth={3}/>{en ? 'Unlocked' : 'Deblocat'}</>
          : <><LockKeyhole size={13}/>{en ? missing+' XP left' : 'Încă '+missing+' XP'}</>}</span>
      </div>
      {unlocked && !preview && selected > 1 && <Link to={selected===5 ? '/shop?item=vip5' : '/profile/vouchers'} onClick={onClose}
        aria-label={en ? 'View reward' : 'Vezi premiul'}><ArrowUpRight size={20}/></Link>}
    </div>
  </AwardDialog>
}
