import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'
import booklet from '../../mockups/pasaport-nibiru.html?raw'
import { scopedKey } from '../demo/session'
import { IcArrowRight, IcCheck, IcChevronLeft, IcClose } from '../ui/icons'
import { ANSWERS_KEY, OTHER_KEY } from './passportStatus'
import s from './CreatePassport.module.css'

// Crearea pașaportului pentru cine are deja cont, dar nu are încă pașaport (după update).
// Variantele vin din pașaportul existent (mockups/pasaport-nibiru.html), ca răspunsurile să fie valide acolo.
type Key = 'recompense' | 'artisti' | 'muzica' | 'mancare' | 'atractii' | 'spectacole'
type Accent = 'pink' | 'yellow' | 'blue' | 'purple'
export type Answers = Record<Key, string[]>

const OPTIONS = Object.fromEntries(
  Array.from(new DOMParser().parseFromString(booklet, 'text/html').querySelectorAll<HTMLElement>('.chips[data-key]'),
    g => [g.dataset.key!, g.textContent!.split(',')]),
) as Record<Key, string[]>


// Legături între răspunsuri: artiști → muzică, mâncare → localuri din shop.
const ARTIST_MUSIC: Record<string, string[]> = {
  Mada: ['Pop'], Lunera: ['Pop'], 'Nova D.': ['Pop'], Kayro: ['Hip-hop'], Dariox: ['Electronică', 'House'], 'The Midnights': ['Rock'],
}
const ARTIST_IMG: Record<string, [string, string]> = {
  Mada: ['/media/artist-mada.webp', '50% 40%'], Lunera: ['/media/artist-lunera.webp', '58% 37%'], 'Nova D.': ['/media/artist-nova-d.webp', '55% 37%'],
  Kayro: ['/media/artist-kayro.webp', '52% 37%'], Dariox: ['/media/artist-dariox.webp', '45% 33%'], 'The Midnights': ['/media/artist-the-midnights.webp', '52% 38%'],
}
const FOOD_SHOP: Record<string, string> = { Burgeri: 'Bunzo', 'Crispy chicken': 'Crispo', Pizza: 'Luno', 'Fresh bowls': 'Solia', 'Fructe de mare': 'Marea' }

type Step = { key: Key; tag: string; color: Accent; title: string; hint: string }
const STEPS: Step[] = [
  { key: 'recompense', tag: 'Recompense', color: 'pink', title: 'Ce recompense te-ar motiva să faci o misiune Adventures?', hint: 'Le punem în față când îți alegem quest-urile și premiile.' },
  { key: 'artisti', tag: 'Artiști', color: 'purple', title: 'Care sunt artiștii tăi preferați?', hint: 'La pasul următor îți bifăm automat genurile lor.' },
  { key: 'muzica', tag: 'Muzică', color: 'pink', title: 'Ce muzică preferi?', hint: 'Cele marcate vin din artiștii aleși. Poți adăuga sau scoate oricare.' },
  { key: 'mancare', tag: 'Mâncare', color: 'yellow', title: 'Care sunt preferințele tale culinare?', hint: 'Cele cu nume de local au o ofertă în shop.' },
  { key: 'atractii', tag: 'Atracții', color: 'blue', title: 'Ce atracții ai vrea să încerci la NIBIRU?', hint: 'Le folosim în recomandări și în planul tău.' },
  { key: 'spectacole', tag: 'Spectacole', color: 'purple', title: 'Ce fel de spectacole sau expoziții îți plac?', hint: 'Le adăugăm în planificator, în serile în care vii.' },
]
const EMPTY: Answers = { recompense: [], artisti: [], muzica: [], mancare: [], atractii: [], spectacole: [] }
const count = (n: number) => (n === 0 ? 'Nicio alegere' : n === 1 ? 'O alegere' : `${n} alegeri`)

export function CreatePassport({ onClose, fromUpdate }: { onClose: () => void; fromUpdate?: boolean }) {
  const navigate = useNavigate()
  const [a, setA] = useState<Answers>(EMPTY)
  const [other, setOther] = useState<Partial<Record<Key, string>>>({})
  const [picked, setPicked] = useState<Partial<Record<Key, boolean>>>({}) // „Altceva” bifat
  const [step, setStep] = useState(-1) // -1 = intro
  const [dir, setDir] = useState<'fwd' | 'back'>('fwd')
  const [suggested, setSuggested] = useState<string[]>([])
  const [done, setDone] = useState(false)
  const [closing, setClosing] = useState(false)

  const close = () => { setClosing(true); setTimeout(onClose, 260) }
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = ''; removeEventListener('keydown', onKey) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const cur = step >= 0 ? STEPS[step] : null
  const ready = !cur || ((a[cur.key].length > 0 || !!picked[cur.key]) && (!picked[cur.key] || !!other[cur.key]?.trim()))

  const go = (n: number) => {
    if (cur?.key === 'artisti' && n > step) {
      const music = [...new Set(a.artisti.flatMap(x => ARTIST_MUSIC[x] ?? []))].filter(m => OPTIONS.muzica.includes(m))
      setSuggested(music)
      setA(x => ({ ...x, muzica: [...new Set([...x.muzica, ...music])] }))
    }
    setDir(n > step ? 'fwd' : 'back')
    setStep(n)
  }
  const finish = () => {
    try {
      localStorage.setItem(scopedKey(ANSWERS_KEY), JSON.stringify(a))
      localStorage.setItem(scopedKey(OTHER_KEY), JSON.stringify(other))
    } catch { /* fără stocare: ecranul final apare oricum */ }
    setDone(true)
    navigator.vibrate?.([30, 50, 90])
  }
  const toggle = (k: Key, v: string) => setA(x => ({ ...x, [k]: x[k].includes(v) ? x[k].filter(y => y !== v) : [...x[k], v] }))

  return createPortal(
    <div className={`${s.overlay} ${closing ? s.closing : ''}`} onClick={close}>
      <div className={s.sheet} role="dialog" aria-modal="true" aria-label="Creează pașaportul NIBIRU" onClick={e => e.stopPropagation()}>
        <div className={s.grab} aria-hidden="true" />
        <header className={s.head}>
          <span className={s.kicker}>{done ? 'Pașaport creat' : fromUpdate ? 'Nou în aplicație' : 'Pașaportul NIBIRU'}</span>
          <button className={s.x} onClick={close} aria-label="Închide"><IcClose size={20} /></button>
        </header>

        {done ? (
          <Done a={a} other={other} onOpen={() => { close(); navigate('/pasaport') }} onQuests={() => { close(); navigate('/adventures') }} />
        ) : (
          <>
            {cur && (
              <div className={s.progress} aria-label={`Întrebarea ${step + 1} din ${STEPS.length}`}>
                {STEPS.map((st, i) => <i key={st.key} className={i <= step ? s.on : ''} style={{ '--c': `var(--${st.color})` } as CSSProperties} />)}
              </div>
            )}
            <div className={s.body}>
              <div key={step} className={`${s.step} ${dir === 'fwd' ? s.fwd : s.back}`} style={{ '--c': `var(--${cur?.color ?? 'purple'})` } as CSSProperties}>
                {!cur ? <Intro fromUpdate={fromUpdate} /> : (
                  <>
                    <p className={s.num}><b>{cur.tag}</b> · {String(step + 1).padStart(2, '0')} / {String(STEPS.length).padStart(2, '0')}</p>
                    <h2 className={s.q}>{cur.title}</h2>
                    <p className={s.hint}>{cur.hint}</p>
                    {cur.key === 'artisti' ? (
                      <div className={s.artists} role="group">
                        {OPTIONS.artisti.map((name, i) => {
                          const on = a.artisti.includes(name)
                          const [img, face] = ARTIST_IMG[name] ?? ['', 'center']
                          return (
                            <button key={name} role="checkbox" aria-checked={on} className={`${s.artist} ${on ? s.artistOn : ''}`} style={{ '--i': i } as CSSProperties} onClick={() => toggle('artisti', name)}>
                              <span className={s.photo}>{img && <img src={img} alt="" style={{ objectPosition: face, transformOrigin: face }} />}<span className={s.tick}><IcCheck size={16} /></span></span>
                              <strong>{name}</strong>
                            </button>
                          )
                        })}
                        <button role="checkbox" aria-checked={!!picked.artisti} className={`${s.artist} ${picked.artisti ? s.artistOn : ''}`} onClick={() => setPicked(p => ({ ...p, artisti: !p.artisti }))}>
                          <span className={`${s.photo} ${s.ownPhoto}`}><b>+</b><span className={s.tick}><IcCheck size={16} /></span></span>
                          <strong>Alt artist</strong>
                        </button>
                      </div>
                    ) : (
                      <div className={s.chips} role="group">
                        {OPTIONS[cur.key].map((o, i) => {
                          const on = a[cur.key].includes(o)
                          const tag = cur.key === 'muzica' && suggested.includes(o) ? 'din artiști' : cur.key === 'mancare' ? FOOD_SHOP[o] : undefined
                          return (
                            <button key={o} role="checkbox" aria-checked={on} className={`${s.chip} ${on ? s.chipOn : ''}`} style={{ '--i': i } as CSSProperties} onClick={() => toggle(cur.key, o)}>
                              {on && <IcCheck size={14} />}{o}{tag && <em>{tag}</em>}
                            </button>
                          )
                        })}
                        <button role="checkbox" aria-checked={!!picked[cur.key]} className={`${s.chip} ${picked[cur.key] ? s.chipOn : ''}`} onClick={() => setPicked(p => ({ ...p, [cur.key]: !p[cur.key] }))}>
                          {picked[cur.key] && <IcCheck size={14} />}Altceva<em>scrie tu</em>
                        </button>
                      </div>
                    )}
                    {picked[cur.key] && (
                      <input className={s.own} autoFocus value={other[cur.key] ?? ''} maxLength={60} placeholder={cur.key === 'artisti' ? 'Ce artist vrei să vezi?' : 'Scrie ce îți place'} onChange={e => setOther(o => ({ ...o, [cur.key]: e.target.value }))} />
                    )}
                    <p className={s.count}>{count(a[cur.key].length + (picked[cur.key] ? 1 : 0))} · poți alege mai multe</p>
                  </>
                )}
              </div>
            </div>
            <footer className={s.foot}>
              {step >= 0 ? <button className={s.backBtn} onClick={() => go(step - 1)}><IcChevronLeft size={20} />Înapoi</button>
                : fromUpdate ? <button className={s.backBtn} onClick={close}>Mai târziu</button> : <span />}
              <button className={s.next} disabled={!ready} onClick={() => (step < STEPS.length - 1 ? go(step + 1) : finish())}>
                {step < 0 ? 'Începe' : step < STEPS.length - 1 ? 'Continuă' : 'Creează pașaportul'}
                <IcArrowRight size={18} strokeWidth={2.4} />
              </button>
            </footer>
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}

function Cover() {
  return (
    <div className={s.cover} aria-hidden="true">
      <span className={s.coverTop}>Republica festivalului<br />NIBIRU · Costinești</span>
      <span className={s.planet}><i /></span>
      <span className={s.coverWord}>PAȘAPORT</span>
    </div>
  )
}

function Intro({ fromUpdate }: { fromUpdate?: boolean }) {
  return (
    <div className={s.intro}>
      <Cover />
      {fromUpdate && <span className={s.newBadge}><i />Nou · Pașaportul NIBIRU</span>}
      <h2 className={s.q}>Creează-ți pașaportul NIBIRU</h2>
      <p className={s.hint}>Contul tău e gata, îți lipsește doar pașaportul. 6 întrebări, un minut: din răspunsuri îți alegem quest-urile, ofertele din shop și ce intră în planul tău.</p>
      <div className={s.links}>
        <span style={{ '--c': 'var(--pink)' } as CSSProperties}>Quests</span>
        <span style={{ '--c': 'var(--yellow)' } as CSSProperties}>Shop săptămânal</span>
        <span style={{ '--c': 'var(--blue)' } as CSSProperties}>Planificator</span>
      </div>
    </div>
  )
}

function Done({ a, other, onOpen, onQuests }: { a: Answers; other: Partial<Record<Key, string>>; onOpen: () => void; onQuests: () => void }) {
  const shops = a.mancare.map(f => FOOD_SHOP[f]).filter(Boolean)
  const list = (k: Key) => [...a[k], ...(other[k]?.trim() ? [other[k]!.trim()] : [])]
  const [issued] = useState(() => new Date().toLocaleDateString('ro-RO'))
  return (
    <div className={s.issued}>
      <div className={s.issuedCover}>
        <Cover />
        <div className={s.stamp}><small>Emis</small><strong>NIBIRU</strong><small>{issued}</small></div>
      </div>
      <h3 className={s.subhead}>Ce am pregătit pentru tine</h3>
      <div className={s.ready}>
        <div style={{ '--c': 'var(--purple)' } as CSSProperties}>
          <span className={s.faces}>{a.artisti.slice(0, 4).map(n => ARTIST_IMG[n] && <span key={n}><img src={ARTIST_IMG[n][0]} alt="" style={{ objectPosition: ARTIST_IMG[n][1], transformOrigin: ARTIST_IMG[n][1], transform: 'scale(2.2)' }} /></span>)}</span>
          <p><b>{list('artisti').length} artiști urmăriți</b>Îți spunem când urcă pe scenă.</p>
        </div>
        <div style={{ '--c': 'var(--yellow)' } as CSSProperties}>
          <span className={s.big}>{shops.length}</span>
          <p><b>{shops.length === 1 ? 'ofertă' : 'oferte'} în shop pe gustul tău</b>{shops.length ? shops.join(', ') : 'Revino luni pentru oferte noi.'}</p>
        </div>
      </div>
      <ul className={s.summary}>
        {STEPS.map(st => (
          <li key={st.key} style={{ '--c': `var(--${st.color})` } as CSSProperties}><i />{st.tag}<span>{list(st.key).join(' · ')}</span></li>
        ))}
      </ul>
      <div className={s.issuedActions}>
        <button className={s.next} onClick={onOpen}>Deschide pașaportul <IcArrowRight size={18} strokeWidth={2.4} /></button>
        <button className={s.secondary} onClick={onQuests}>Mergi la Quests</button>
      </div>
    </div>
  )
}
