import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, LockKeyhole, Sparkles, Tickets, X } from 'lucide-react'
import { sendAction, usePassport } from '../passport/progress'
import type { Progress } from '../passport/types'
import { ITEMS, itemFor, type Item } from './catalog'
import s from './Shop.module.css'

// Local illustrations from the team's Weekly Shop concept.
const art = import.meta.glob<string>('./art/*.svg', { eager: true, import: 'default' })
const image = (name: string) => art['./art/' + name + '.svg']
const golden = (progress: Progress) => progress.stamps.some(stamp => stamp.id === 'worlds')
const locked = (p: Progress, item: Item) => item.requires && !p.stamps.some(stamp => stamp.id === item.requires)
const pathTo = (id: string) => '/shop?item=' + id

function Price({ value }: { value: number }) {
  return <span className={s.price}>
    <b aria-hidden="true">N</b>{value} <small>monede</small>
  </span>
}

function GoldenTicket({ progress }: { progress: Progress }) {
  const hasTicket = golden(progress)
  const days = hasTicket ? 3 : new Set(progress.steps.filter(s => s.id === 'worlds').map(s => s.day)).size
  return (
    <section className={s.gold}>
      <img src={image('ticket')} alt="" />
      <small><Sparkles size={12} /> Dream Weekend · Demo</small>
      <h2>Golden<br /><em>Ticket.</em></h2>
      <p>{hasTicket ? 'Bilet de colecție deblocat în pașaport.' : 'Termină 3 Days, 3 Worlds pentru biletul tău.'}</p>
      <div className={s.days}>
        {[1, 2, 3].map(n => <i key={n} className={days >= n ? s.filled : ''} />)}
        {days}/3 zile
      </div>
      {hasTicket ? <b><Check size={16}/> Obținut gratuit</b>
        : <Link to="/adventures">Vezi misiunile <ChevronRight size={16}/></Link>}
      <span>Simulare fără tragere la sorți sau premii reale.</span>
    </section>
  )
}

export function PurchaseList({ progress }: { progress: Progress }) {
  return <section className={s.wallet}>
    <Link className={s.shopLink} to="/shop"><Tickets size={20} /> Weekly Shop <ArrowUpRight size={18}/></Link>
    {golden(progress) && <Link className={s.voucher} to="/shop">
      <img src={image('ticket')} alt="" /><span><b>Golden Ticket</b><small>Dream Weekend · Demo</small></span><ChevronRight size={18}/>
    </Link>}
    {progress.stamps.some(stamp => stamp.id === 'taste') && !progress.purchases.some(p => p.id === 'bunzo') &&
      <Link className={s.voucher} to={pathTo('bunzo')}>
        <img src={image('bunzo')} alt=""/>
        <span><b>−50% la meniu BUNZO</b><small>Ia voucherul gratuit</small></span><ChevronRight size={18}/>
      </Link>}
    {progress.purchases.map(p => {
      const item = itemFor(p.id)
      return item && <Link className={s.voucher} key={p.id} to={pathTo(p.id)}>
        <img src={image(item.art)} alt="" />
        <span><b>{item.name}</b><small>{item.brand} · {p.usedAt ? 'Folosit' : 'Disponibil'}</small><small>{p.code}</small></span>
        <ChevronRight size={18}/>
      </Link>
    })}
  </section>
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
    <div className={s.art + ' ' + s[item.tone]}>
      <img src={image(item.art)} alt="" />
      <button aria-label="Închide" className={s.close} onClick={close} disabled={busy}><X size={20}/></button>
    </div>
    <div className={s.detail}>
      <small>{item.brand} · Demo</small>
      <h2 id="product-name">{item.name}</h2>
      <p>{restricted ? 'Termină Taste the World ca să primești reducerea de 50% la următorul meniu BUNZO.' : item.detail}</p>
      {owned ? <>
        <div className={s.code}><strong>{owned.code}</strong><span>{owned.usedAt ? 'Folosit' : 'Disponibil'}</span></div>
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
  const { progress, error, refresh, apply } = usePassport()
  const [params, setParams] = useSearchParams()
  const selected = itemFor(params.get('item') ?? '')
  if (error || !progress) return <main className={s.page}>
    {error ? <div role="alert">{error}<button className={s.cta} onClick={refresh}>Reîncearcă</button></div>
      : <p role="status">Se verifică soldul…</p>}
  </main>

  return <main className={s.page}>
    <header>
      <Link to="/adventures"><ChevronLeft size={17}/> Quests</Link>
      <Link to="/profile/vouchers"><Tickets size={17}/> Voucherele mele</Link>
    </header>
    <div className={s.title}>
      <h1>Weekly Shop<span>.</span></h1>
      <Price value={progress.coins} />
    </div>
    <p>Ediția 01 · Demo. Ai {progress.xp} XP. Când cheltuiești monede, nivelul rămâne același.</p>
    <GoldenTicket progress={progress}/>
    <h2 className={s.heading}>Recompensele săptămânii</h2>
    <p>Poți lua fiecare voucher o dată în această ediție.</p>
    <div className={s.goods}>
      {ITEMS.map(item => {
        const owned = progress.purchases.find(p => p.id === item.id)
        return <button key={item.id} className={s.card + (item.requires ? ' ' + s.special : '')}
          onClick={() => setParams({ item: item.id }, { replace: true, preventScrollReset: true })}>
          <div className={s.art + ' ' + s[item.tone]}><img src={image(item.art)} alt="" /></div>
          <div className={s.info}>
            <small>{item.requires ? 'Taste the World' : item.brand}</small>
            <strong>{item.name}{item.requires && ' BUNZO'}</strong>
            {owned ? <b><Check size={15}/>{owned.usedAt ? 'Folosit' : 'În vouchere'}</b>
              : locked(progress, item) ? <b><LockKeyhole size={13}/> De deblocat</b>
              : item.cost ? <Price value={item.cost} /> : <b>Ia voucherul gratuit</b>}
          </div>
        </button>
      })}
    </div>
    {selected && <Product key={selected.id} item={selected} progress={progress} apply={apply}
      close={() => setParams({}, { replace: true, preventScrollReset: true })}/>}
  </main>
}
