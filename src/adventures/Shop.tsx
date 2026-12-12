import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { IcArrowRight, IcCheck, IcChevronLeft, IcClose, IcLock } from '../ui/icons'
import { SHOP, buy, nextReset, useProgress, type Reward, type ShopItem } from './quests'
import s from './Shop.module.css'

/** Numărătoarea până lunea viitoare, actualizată în fiecare minut. */
function useCountdown() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])
  const ms = nextReset(new Date(now)).getTime() - now
  const d = Math.floor(ms / 86_400_000)
  const h = Math.floor(ms / 3_600_000) % 24
  const m = Math.floor(ms / 60_000) % 60
  return `${d}z ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`
}

/** Soldul animat: numără spre valoarea nouă. */
function useTicker(value: number) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    const start = from.current
    if (start === value) return
    const t0 = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 700)
      setShown(Math.round(start + (value - start) * (1 - (1 - k) ** 3)))
      if (k < 1) raf = requestAnimationFrame(tick)
      else from.current = value
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return shown
}

export function ShopButton() {
  const p = useProgress()
  const [open, setOpen] = useState(false)
  const left = useCountdown()
  const affordable = SHOP.filter(i => i.cost <= p.np && !p.bought.includes(i.id)).length
  return (
    <>
      <button className={s.entry} onClick={() => setOpen(true)} aria-haspopup="dialog">
        <span className={s.entryArt} aria-hidden="true">
          {SHOP.slice(0, 3).map((i, n) => <img key={i.id} src={i.img} alt="" style={{ '--n': n } as CSSProperties} />)}
        </span>
        <span className={s.entryText}>
          <small>Shop săptămânal · se schimbă în {left}</small>
          <strong>Cheltuie Nibiru Points</strong>
          <span>{affordable ? `${affordable} premii pe care le poți lua acum` : 'Strânge puncte din quest-uri'}</span>
        </span>
        <IcArrowRight size={20} strokeWidth={2.4} />
      </button>
      {open && <ShopSheet onClose={() => setOpen(false)} />}
    </>
  )
}

function ShopSheet({ onClose }: { onClose: () => void }) {
  const p = useProgress()
  const balance = useTicker(p.np)
  const left = useCountdown()
  const [pick, setPick] = useState<ShopItem | null>(null)
  const [won, setWon] = useState<Reward | null>(null)
  const [closing, setClosing] = useState(false)
  const [spent, setSpent] = useState(0)

  const close = () => {
    setClosing(true)
    setTimeout(onClose, 260)
  }
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const claim = (item: ShopItem) => {
    const r = buy(item)
    if (!r) return
    setSpent(item.cost)
    navigator.vibrate?.([20, 30, 50])
    setTimeout(() => setWon(r), 650)
  }

  return createPortal(
    <div className={`${s.overlay} ${closing ? s.closing : ''}`} onClick={close}>
      <div className={s.sheet} role="dialog" aria-modal="true" aria-label="Shop săptămânal" onClick={e => e.stopPropagation()}>
        <div className={s.grab} aria-hidden="true" />
        <header className={s.head}>
          {pick ? (
            <button className={s.icon} onClick={() => { setPick(null); setWon(null) }} aria-label="Înapoi"><IcChevronLeft size={22} /></button>
          ) : <span className={s.kicker}>Shop săptămânal</span>}
          <div className={s.balance} aria-live="polite">
            <b className={s.coin}>N</b>
            <strong>{balance}</strong>
            <span>NP</span>
            {spent > 0 && <em key={p.np} className={s.spent}>−{spent}</em>}
          </div>
          <button className={s.icon} onClick={close} aria-label="Închide"><IcClose size={20} /></button>
        </header>

        {!pick ? (
          <div className={s.body}>
            <div className={s.hero}>
              <h2>Premii pentru<br />Nibiru Points</h2>
              <p>Oferte noi în fiecare luni. Le revendici cu punctele din quest-uri și le arăți la casă.</p>
              <span className={s.timer}><i />Se schimbă în {left}</span>
            </div>
            <div className={s.grid}>
              {SHOP.map((item, i) => {
                const owned = p.bought.includes(item.id)
                const short = item.cost - p.np
                return (
                  <button key={item.id} className={`${s.card} ${owned ? s.owned : ''}`} style={{ '--i': i, '--c': `var(--${item.color ?? 'yellow'})` } as CSSProperties} onClick={() => setPick(item)}>
                    <span className={s.art}>
                      {item.img ? <img src={item.img} alt="" loading="lazy" /> : <span className={s.exp}><strong>{item.detail}</strong></span>}
                      {item.tag && <span className={s.tag}>{item.tag}</span>}
                      {owned && <span className={s.ownedBadge}><IcCheck size={14} />Revendicat</span>}
                    </span>
                    <span className={s.cardBody}>
                      <small>{item.brand}</small>
                      <strong>{item.title}</strong>
                      <span className={s.cardFoot}>
                        <span className={`${s.price} ${short > 0 && !owned ? s.locked : ''}`}>
                          {short > 0 && !owned ? <IcLock size={12} /> : <b className={s.coinSm}>N</b>}{item.cost}
                        </span>
                        <span className={s.stock}>{item.stock} rămase</span>
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
            <p className={s.note}>Premii de test pentru demo. Ofertele sunt create de echipă.</p>
          </div>
        ) : (
          <Detail item={pick} won={won} np={p.np} owned={p.bought.includes(pick.id)} onClaim={() => claim(pick)} onBack={() => { setPick(null); setWon(null) }} />
        )}
      </div>
    </div>,
    document.body,
  )
}

function Detail({ item, won, np, owned, onClaim, onBack }: { item: ShopItem; won: Reward | null; np: number; owned: boolean; onClaim: () => void; onBack: () => void }) {
  const [paying, setPaying] = useState(false)
  const short = item.cost - np
  const pay = () => {
    setPaying(true)
    onClaim()
  }
  return (
    <div className={s.detail} style={{ '--c': `var(--${item.color ?? 'yellow'})` } as CSSProperties}>
      <div className={`${s.detailArt} ${won ? s.flipped : ''}`}>
        <div className={s.front}>
          {item.img ? <img src={item.img} alt={`${item.brand}: ${item.title}`} /> : <span className={s.expBig}><small>{item.brand}</small><strong>{item.title}</strong></span>}
        </div>
        <div className={s.back}>
          {won && (
            <div className={s.ticket}>
              <small>Voucher activ</small>
              <strong>{won.title}</strong>
              <div className={s.barcode} aria-hidden="true" />
              <span className={s.code}>{won.code}</span>
              <p>Arată codul la casă. Îl găsești oricând în Recompensele tale.</p>
            </div>
          )}
        </div>
        {paying && !won && <div className={s.coins} aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ '--k': i } as CSSProperties}>N</i>)}</div>}
      </div>

      <div className={s.info}>
        <small>{item.brand}</small>
        <h2>{item.title}</h2>
        <p>{item.detail}</p>
        <div className={s.meta}>
          <span><b className={s.coinSm}>N</b>{item.cost} Nibiru Points</span>
          <span>{item.stock} rămase săptămâna asta</span>
        </div>
      </div>

      <div className={s.cta}>
        {won || owned ? (
          <button className={s.claim} onClick={onBack}>Înapoi la shop</button>
        ) : short > 0 ? (
          <button className={s.claim} disabled>Îți mai trebuie {short} NP · fă un quest</button>
        ) : (
          <button className={`${s.claim} ${paying ? s.paying : ''}`} onClick={pay} disabled={paying}>
            {paying ? 'Se revendică…' : <>Revendică pentru {item.cost} NP <IcArrowRight size={18} strokeWidth={2.4} /></>}
          </button>
        )}
      </div>
    </div>
  )
}
