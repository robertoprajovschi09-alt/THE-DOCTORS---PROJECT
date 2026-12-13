import { LevelButton } from '../adventures/LevelMap'
import { restaurantOffer } from '../visit/nowRules'
import { useVisit, visitPerson } from '../visit/profile'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, Clock3, Crown, LockKeyhole, Shirt, Tickets, X } from 'lucide-react'
import { usePrefs } from '../ui/prefs'
import { activeDemo } from '../demo/session'
import { sendAction, usePassport } from '../passport/progress'
import type { Progress } from '../passport/types'
import { ITEMS, itemFor, locked, offersFor, unclaimedGifts, weekCountdown, type Item } from './catalog'
import s from './Shop.module.css'

const art = import.meta.glob<string>('./art/*.svg', { eager: true, import: 'default' })
const image = (name: string) => art['./art/' + name + '.svg']
const golden = (progress: Progress) => progress.stamps.some(entry => entry.id === 'worlds')
const pathTo = (id: string) => '/shop?item=' + id
const gifts = ITEMS.filter(item => !item.cost)


function Illustration({ item }: { item: Item }) {
  if (item.photo != null) return <img className={s.photo} src={'/media/' + item.photo + '.webp'} alt="" />
  if (item.art === 'vip') return <span className={s.vip} aria-hidden="true">
    <Crown size={38} strokeWidth={2} fill="currentColor"/><b>VIP</b>
  </span>
  if (item.art === 'shirt') return <span className={s.shirt} aria-hidden="true">
    <Shirt strokeWidth={1} fill="#17131a" /><b>NIBIRU</b>
  </span>
  return <img src={image(item.art)} alt="" />
}

function Countdown() {
  const [left, setLeft] = useState(() => weekCountdown(new Date()))
  useEffect(() => {
    const timer = setInterval(() => setLeft(weekCountdown(new Date())), 30_000)
    return () => clearInterval(timer)
  }, [])
  return <span className={s.timer}><Clock3 size={14} /> Demo · până luni {left}</span>
}

function Price({ value, unavailable = false }: { value: number; unavailable?: boolean }) {
  return <span className={s.price + (unavailable ? ' ' + s.locked : '')}>
    {unavailable ? <LockKeyhole size={13} /> : <b aria-hidden="true">N</b>}
    {value} <small>monede</small>
  </span>
}

// Animate the confirmed balance, never a speculative debit while D1 is pending.
function Balance({ value }: { value: number }) {
  const [shown, setShown] = useState(value)
  const current = useRef(value)
  useEffect(() => {
    const start = current.current
    if (start === value) return
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650
    const t0 = performance.now()
    const tick = (time: number) => {
      const t = duration ? Math.max(0, Math.min(1, (time - t0) / duration)) : 1
      current.current = Math.round(start + (value - start) * (1 - (1 - t) ** 3))
      setShown(current.current)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    let frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return <span className={s.balance} role="status" aria-label={'Sold ' + value + ' monede'}>
    <span aria-hidden="true"><Price value={shown}/></span>
  </span>
}

function GoldenTicket({ progress }: { progress: Progress }) {
  const en = usePrefs().lang === 'en'
  const hasTicket = golden(progress)
  return (
    <section className={s.gold}>
      <img src={image('ticket')} alt="" />
      <small>Dream Weekend · Demo</small>
      <h2>Golden<br /><em>Ticket.</em></h2>
      <p>{hasTicket
        ? (en ? 'Find your ticket in My account → Vouchers.' : 'Găsești biletul în Contul meu → Vouchere.')
        : (en ? 'Finish 3 Days, 3 Worlds to unlock your ticket.' : 'Termină 3 Days, 3 Worlds pentru biletul tău.')}</p>
      {hasTicket ? <b><Check size={16}/> {en ? 'Unlocked for free' : 'Obținut gratuit'}</b>
        : <Link to="/adventures">{en ? 'View quests' : 'Vezi misiunile'} <ChevronRight size={16}/></Link>}
      <span>{en ? 'Demo only. No prize draw or real prizes.' : 'Simulare fără tragere la sorți sau premii reale.'}</span>
    </section>
  )
}

export function PurchaseList({ progress }: { progress: Progress }) {
  return <section className={s.wallet}>
    <Link className={s.shopLink} to="/shop"><Tickets size={20} /> Weekly Shop <ArrowUpRight size={18}/></Link>
    {golden(progress) && <Link className={s.voucher} to="/shop">
      <img src={image('ticket')} alt="" /><span><b>Golden Ticket</b><small>Dream Weekend · Demo</small></span><ChevronRight size={18}/>
    </Link>}
    {unclaimedGifts(progress).map(item =>
      <Link key={item.id} className={s.voucher} to={pathTo(item.id)}>
        <Illustration item={item}/>
        <span><b>{item.name}{item.requires && ' BUNZO'}</b><small>{item.brand} · Ia voucherul gratuit</small></span><ChevronRight size={18}/>
      </Link>)}
    {progress.purchases.map(p => {
      const item = itemFor(p.id)
      return item && <Link className={s.voucher} key={p.id} to={pathTo(p.id)}>
        <Illustration item={item}/>
        <span><b>{item.name}</b><small>{item.brand} · {p.usedAt ? 'Folosit' : 'Disponibil'}</small><small>{p.code}</small></span>
        <ChevronRight size={18}/>
      </Link>
    })}
  </section>
}

function Offer({ item, progress, open, recommended }: { item: Item; progress: Progress; open: () => void; recommended: boolean }) {
  const owned = progress.purchases.find(p => p.id === item.id)
  const tag = recommended ? 'Pentru tine' : item.tag
  return <button className={s.card + (!item.cost ? ' ' + s.special : '')} onClick={open} aria-haspopup="dialog">
    <span className={s.art + ' ' + s[item.tone]}>
      <Illustration item={item}/>
    </span>
    <span className={s.info}>
      <span className={s.caption}>
        <small>{item.requires ? 'Taste the World' : item.brand}</small>
        {tag && <span className={s.tag + (recommended ? ' ' + s.pick : '')}>{tag}</span>}
      </span>
      <strong>{item.name}{item.requires && ' BUNZO'}</strong>
      {owned ? <b><Check size={15}/>{owned.usedAt ? 'Folosit' : 'În vouchere'}</b>
        : locked(progress, item) ? <b><LockKeyhole size={13}/> De deblocat</b>
        : item.cost ? <span className={s.foot}>
          <Price value={item.cost} unavailable={item.cost > progress.coins}/>
          {item.demoStock && <small>Stoc demo · {item.demoStock}</small>}
        </span> : <b>Ia voucherul gratuit</b>}
    </span>
  </button>
}

function Product({ item, progress, apply, close }: {
  item: Item; progress: Progress; apply: (next: Progress) => void; close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [failure, setFailure] = useState('')
  const owned = progress.purchases.find(p => p.id === item.id)
  const missing = item.cost - progress.coins
  const restricted = locked(progress, item)

  useEffect(() => {
    const modal = ref.current!
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    modal.showModal()
    return () => { document.body.style.overflow = overflow; modal.close() }
  }, [])

  async function submit(action: 'buy' | 'redeem') {
    if (busy) return
    setBusy(true)
    setFailure('')
    setMessage('')
    try {
      const result = await sendAction({ action, id: item.id })
      apply(result)
      setConfirm(false)
      setMessage(result.message ?? '')
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'Cererea nu a reușit. Încearcă din nou.')
    } finally { setBusy(false) }
  }

  return <dialog ref={ref} aria-labelledby="product-name" className={s.modal}
    onCancel={event => { event.preventDefault(); if (!busy) close() }}>
    <header>
      <Balance value={progress.coins}/>
      <button aria-label="Închide" className={s.close} onClick={close} disabled={busy}><X size={20}/></button>
    </header>
    <div className={s.flip + (owned ? ' ' + s.flipped : '')}>
      <div className={s.art + ' ' + s[item.tone]}><Illustration item={item}/></div>
      <div className={s.ticket}>
        {owned && <>
          <small><Tickets size={18}/> Voucher demo · {owned.usedAt ? 'Folosit' : 'Disponibil'}</small>
          <strong>{item.brand}</strong>
          <span className={s.barcode} aria-hidden="true" />
          <code>{owned.code}</code>
        </>}
      </div>
    </div>
    <div className={s.detail}>
      <small>{item.brand} · Demo {item.demoStock && '· Stoc ilustrativ ' + item.demoStock}</small>
      <h2 id="product-name">{item.name}</h2>
      <p>{!owned && restricted
        ? item.minLevel ? 'Ajungi la nivelul ' + item.minLevel + ' și primești o seară VIP gratuită în Nibiru Arena.'
          : 'Termină Taste the World ca să primești reducerea de 50% la următorul meniu BUNZO.'
        : item.detail}</p>
      {owned ? <>
        {owned.usedAt ? <button className={s.cta} onClick={close}>Înapoi la oferte</button>
          : confirm ? <>
            <p>Voucherul va apărea ca folosit și nu îl vei mai putea activa.</p>
            <button disabled={busy} className={s.cta} onClick={() => submit('redeem')}>
              {busy ? 'Se verifică…' : 'Confirmă folosirea'}
            </button>
            <button className={s.back} disabled={busy} onClick={() => setConfirm(false)}>Păstrează voucherul</button>
          </> : <button className={s.cta} onClick={() => { setConfirm(true); setMessage('') }}>Simulează folosirea</button>}
      </> : restricted || missing > 0 ? <>
        {!restricted && <p>Mai ai nevoie de {missing} {missing === 1 ? 'monedă' : 'monede'}.</p>}
        <Link className={s.cta} to="/adventures">Vezi misiunile <ChevronRight size={18}/></Link>
      </> : <>
        <p>Îți rămân {progress.coins - item.cost} monede și {progress.xp} XP.</p>
        <button className={s.cta} disabled={busy} onClick={() => submit('buy')}>
          {busy ? 'Se verifică…' : item.cost ? 'Confirmă · ' + item.cost + ' monede' : 'Ia voucherul gratuit'}
        </button>
      </>}
      {failure && <p role="alert">{failure}</p>}
      {message && <p role="status">{message}</p>}
      <footer>Voucher demonstrativ, fără valoare comercială.</footer>
    </div>
  </dialog>
}

export default function Shop() {
  const visit = useVisit()
  const person = activeDemo ?? (visit && visitPerson(visit))
  const { progress, error, refresh, apply } = usePassport()
  const [params, setParams] = useSearchParams()
  const selected = itemFor(params.get('item') ?? '')
  if (error || !progress) return <main className={s.page}>
    {error ? <div role="alert">{error}<button className={s.cta} onClick={refresh}>Reîncearcă</button></div>
      : <p role="status">Se verifică soldul…</p>}
  </main>

  const { featured, others } = offersFor(person && {
    kind: person.kind, restaurant: restaurantOffer(person, progress)?.brand ?? '',
  })
  const weekly = [...featured, ...others.filter(item => item.demoStock)]
  const regular = others.filter(item => !item.demoStock)
  const card = (item: Item) => <Offer key={item.id} item={item} progress={progress} recommended={featured.includes(item)}
    open={() => setParams({ item: item.id }, { replace: true, preventScrollReset: true })}/>
  const ticket = golden(progress)
  return <main className={s.page}>
    <header>
      <Link to="/adventures"><ChevronLeft size={17}/> Quests</Link>
      <Balance value={progress.coins}/>
      <Link to="/profile/vouchers" aria-label="Voucherele mele"><Tickets size={17}/> Vouchere</Link>
    </header>
    <div className={s.title}>
      <h1>Weekly Shop<span>.</span></h1>
      <Countdown/>
    </div>
    <p>Schimbă monedele din quest-uri pe premii. Rămâi la <LevelButton xp={progress.xp} className={s.levelButton}>nivelul {progress.level}</LevelButton> cu {progress.xp} XP.</p>
    {ticket && <GoldenTicket progress={progress}/>}
    <div className={s.goods}>{weekly.map(card)}</div>
    <p className={s.note}>Poți lua fiecare voucher o dată. Stocul și cronometrul sunt ilustrative. Ofertele nu se resetează luni.</p>
    <h2 className={s.heading}>Cadouri din quest-uri</h2>
    <div className={s.goods}>{gifts.map(card)}</div>
    {!ticket && <GoldenTicket progress={progress}/>}
    <h2 className={s.heading}>Alte recompense</h2>
    <div className={s.goods}>{regular.map(card)}</div>
    {selected && <Product key={selected.id} item={selected} progress={progress} apply={apply}
      close={() => setParams({}, { replace: true, preventScrollReset: true })}/>}
  </main>
}
