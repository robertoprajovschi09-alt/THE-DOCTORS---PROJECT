import { useEffect, useState, type CSSProperties } from 'react'
import { Link, useNavigate } from 'react-router'
import { IcArrowRight, IcChevronLeft, IcPin } from '../ui/icons'
import {
  HOURS, HOUR_LABELS, MODES, clearAdEvents, useAdEvents, QUIET_DISCOUNT, RESTAURANT, WEEK, estimate, fmt, lei, resetCampaigns, toggleCampaign, totals, useCampaigns,
  type Campaign,
} from './adsData'
import { NewCampaign } from './NewCampaign'
import { ADS_DEMO } from './PlannerSponsored'
import { currentPlan, makePlan, savePlan } from '../planner/storage'
import { EMPTY } from '../planner/plan'
import { SponsoredCard } from './SponsoredCard'
import s from './AdsPortal.module.css'

type Tab = 'overview' | 'campaigns'

/** Portalul NIBIRU Ads pentru restaurante (restaurant demo: Luno Pizza & Pasta). */
export default function AdsPortal() {
  const list = useCampaigns()
  const [tab, setTab] = useState<Tab>('overview')
  const [creating, setCreating] = useState(false)

  // Portalul folosește toată lățimea ecranului (restul aplicației e limitat la lățimea unui telefon).
  useEffect(() => {
    document.documentElement.dataset.wide = ''
    return () => void delete document.documentElement.dataset.wide
  }, [])

  return (
    <div className={s.shell}>
      <aside className={s.side}>
        <Brand />
        <nav className={s.sideNav}>
          <button className={tab === 'overview' ? s.on : ''} onClick={() => setTab('overview')}>Panou</button>
          <button className={tab === 'campaigns' ? s.on : ''} onClick={() => setTab('campaigns')}>Campanii <em>{list.filter(c => c.status === 'active').length}</em></button>
        </nav>
        <button className={s.newSide} onClick={() => setCreating(true)}>+ Campanie nouă</button>
        <Link className={s.exit} to="/"><IcChevronLeft size={16} />Înapoi în aplicație</Link>
      </aside>

      <div className={s.main}>
        <header className={s.top}>
          <Link className={s.back} to="/" aria-label="Înapoi în aplicație"><IcChevronLeft size={20} /></Link>
          <Brand compact />
          <div className={s.account}>
            <span className={s.avatar}>{RESTAURANT.initials}</span>
            <span className={s.accountText}><strong>{RESTAURANT.name}</strong><small><IcPin size={11} />{RESTAURANT.zone}</small></span>
          </div>
        </header>

        <div className={s.tabs} role="tablist">
          <button role="tab" aria-selected={tab === 'overview'} className={tab === 'overview' ? s.on : ''} onClick={() => setTab('overview')}>Panou</button>
          <button role="tab" aria-selected={tab === 'campaigns'} className={tab === 'campaigns' ? s.on : ''} onClick={() => setTab('campaigns')}>Campanii</button>
        </div>

        <main className={s.content} key={tab}>
          {tab === 'overview' ? <Overview list={list} onNew={() => setCreating(true)} /> : <Campaigns list={list} onNew={() => setCreating(true)} />}
        </main>
      </div>

      <button className={s.fab} onClick={() => setCreating(true)}>+ Campanie nouă</button>
      {creating && <NewCampaign onClose={() => setCreating(false)} onDone={() => { setCreating(false); setTab('campaigns') }} />}
    </div>
  )
}

function Brand({ compact }: { compact?: boolean }) {
  return (
    <span className={`${s.brand} ${compact ? s.brandCompact : ''}`}>
      <i aria-hidden="true" />
      <b>NIBIRU</b> Ads
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Panou                                                               */
/* ------------------------------------------------------------------ */

function Overview({ list, onNew }: { list: Campaign[]; onNew: () => void }) {
  const t = totals(list)
  const cpv = t.visits ? t.spent / t.visits : 0
  const active = list.filter(c => c.status === 'active')
  const budget = active.reduce((sum, c) => sum + c.daily * c.days, 0)
  const left = Math.max(0, budget - active.reduce((sum, c) => sum + c.stats.spent, 0))
  const preview = active[0] ?? list[0]

  return (
    <div className={s.grid}>
      <section className={`${s.hello} ${s.span2}`}>
        <div>
          <p className={s.eyebrow}>Ultimele 7 zile</p>
          <h1>Bună, {RESTAURANT.name.split(' ')[0]}.</h1>
          <p>Ai avut <b>{fmt(t.visits)} vizite validate</b> cu QR din recomandările NIBIRU. Asta înseamnă oameni care au intrat efectiv pe ușă.</p>
        </div>
        <div className={s.balance}>
          <small>Buget rămas în campaniile active</small>
          <strong>{lei(Math.round(left))}</strong>
          <button onClick={onNew}>Campanie nouă <IcArrowRight size={14} strokeWidth={2.6} /></button>
        </div>
      </section>

      <LiveDemo list={list} />

      <section className={`${s.kpis} ${s.span2}`}>
        <Kpi label="Afișări" value={fmt(t.impressions)} delta="+12%" color="blue" spark={WEEK.map(d => d.impressions)} />
        <Kpi label="Adăugări în plan" value={fmt(t.plans)} delta="+8%" color="purple" spark={[88, 92, 110, 121, 160, 182, 171]} />
        <Kpi label="Vizite validate (QR)" value={fmt(t.visits)} delta="+19%" color="yellow" spark={WEEK.map(d => d.visits)} />
        <Kpi label="Cost / vizită" value={lei(+cpv.toFixed(2))} delta="−6%" good color="pink" spark={[4.4, 4.2, 4.1, 3.9, 3.8, 3.7, 3.65].map(v => 5 - v)} />
      </section>

      <WeekChart />
      <Funnel t={t} />

      <section className={s.card}>
        <CardHead title="Unde te văd oamenii" sub="Unde au apărut afișările tale" />
        <div className={s.stack} aria-hidden="true">
          <i style={{ width: '64%', background: 'var(--blue)' }} />
          <i style={{ width: '24%', background: 'var(--pink)' }} />
          <i style={{ width: '12%', background: 'var(--yellow)' }} />
        </div>
        <ul className={s.legend}>
          <li><i style={{ background: 'var(--blue)' }} /><span>Recomandări în Planificator</span><b>64%</b></li>
          <li><i style={{ background: 'var(--pink)' }} /><span>Quest-uri sponsorizate</span><b>24%</b></li>
          <li><i style={{ background: 'var(--yellow)' }} /><span>Shop săptămânal</span><b>12%</b></li>
        </ul>
      </section>

      <section className={s.card}>
        <CardHead title="De ce ești recomandat" sub="Preferințele din pașaport ale celor care te-au văzut" />
        <ul className={s.bars}>
          {[['Pizza & paste', 48], ['Vin cu prietenii', 37], ['Buget 200–500 lei', 33], ['Seara, 18–22', 61], ['Vegetarian', 14]].map(([k, v], i) => (
            <li key={k} style={{ '--i': i } as CSSProperties}><span>{k}</span><i><b style={{ width: `${v}%` }} /></i><em>{v}%</em></li>
          ))}
        </ul>
      </section>

      <section className={s.card}>
        <CardHead title="Orele cu cele mai multe vizite" sub="Programează-ți campaniile aici" />
        <div className={s.hours}>
          {HOURS.map((h, i) => (
            <span key={i} title={`${HOUR_LABELS[i]}:00 · ${h}%`}><i style={{ height: `${h}%`, '--i': i } as CSSProperties} className={h > 70 ? s.peak : ''} /></span>
          ))}
        </div>
        <div className={s.hourAxis}><span>12</span><span>16</span><span>20</span><span>00</span><span>02</span></div>
      </section>

      <section className={`${s.card} ${s.zone}`}>
        <CardHead title="Zona ta acum" sub={RESTAURANT.zone} />
        <div className={s.crowd}>
          <div className={s.meter} aria-hidden="true"><i style={{ width: '28%' }} /></div>
          <span><b>Liniștită</b> · 28% ocupare</span>
        </div>
        <p className={s.zoneNote}>Afișările tale costă acum cu <b>{QUIET_DISCOUNT * 100}% mai puțin</b>, pentru că NIBIRU vrea să trimită oameni spre zonele libere.</p>
      </section>

      {preview && (
        <section className={`${s.card} ${s.previewCard} ${s.span2}`}>
          <CardHead title="Așa te văd oamenii în Planificator" sub="Recomandarea apare între opririle din planul lor, marcată Sponsorizat" />
          <div className={s.phone}>
            <div className={s.phoneTop}><span>Planul tău</span><b>15 iul – 17 iul</b></div>
            <div className={s.fakeStop}><time>18:00</time><span>Parcul de distracții</span></div>
            <SponsoredCard campaign={preview} matched={['Pizza & paste']} />
            <div className={s.fakeStop}><time>21:10</time><span>Nibiru Arena</span></div>
          </div>
        </section>
      )}

      <p className={`${s.foot} ${s.span2}`}>
        Date demo pentru prezentare. <button onClick={resetCampaigns}>Resetează campaniile demo</button>
      </p>
    </div>
  )
}

/** Deschide Planificatorul ca vizitator; dacă nu există încă un plan, pregătim unul ca să ajungă direct la recomandări. */
function openAsVisitor(navigate: (to: string) => void) {
  sessionStorage.setItem(ADS_DEMO, '1')
  if (!currentPlan()) savePlan(makePlan({ ...EMPTY, from: '2027-07-15', to: '2027-07-17', time: ['b'], budget: ['b'], company: ['c'], avoid: ['a'], wish: ['a'] }))
  navigate('/plan')
}

/** Prezentarea pentru juriu: deschizi Planificatorul ca vizitator și vezi aici afișarea în timp real. */
function LiveDemo({ list }: { list: Campaign[] }) {
  const events = useAdEvents()
  const navigate = useNavigate()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 5000)
    return () => clearInterval(t)
  }, [])
  const ago = (t: number) => {
    const sec = Math.max(1, Math.round((now - t) / 1000))
    return sec < 60 ? `acum ${sec} s` : sec < 3600 ? `acum ${Math.round(sec / 60)} min` : 'azi'
  }
  const name = (id: string) => list.find(c => c.id === id)?.name ?? 'Campanie'
  const shown = events.filter(e => e.what === 'impressions').length
  const added = events.filter(e => e.what === 'plans').length
  return (
    <section className={`${s.card} ${s.live2} ${s.span2}`}>
      <div className={s.liveHead}>
        <div>
          <p className={s.eyebrow}><i className={s.dot} />Demo live</p>
          <h2>Vezi cum ajunge reclama la vizitator</h2>
        </div>
        <div className={s.liveCount}><b>{shown}</b><small>afișări</small><b>{added}</b><small>în plan</small></div>
      </div>
      <ol className={s.howto}>
        <li><b>1</b>Ai o campanie activă (de ex. „Pizza Duo de seară”).</li>
        <li><b>2</b>Deschizi Planificatorul ca vizitator căruia îi place pizza.</li>
        <li><b>3</b>Recomandarea apare în planul lui, iar aici vezi afișarea pe loc.</li>
      </ol>
      <button className={s.liveBtn} onClick={() => openAsVisitor(navigate)}>Vezi recomandarea ca vizitator <IcArrowRight size={16} strokeWidth={2.6} /></button>
      {events.length > 0 && (
        <ul className={s.feed}>
          {events.slice(0, 4).map(e => (
            <li key={e.t + e.what}>
              <i className={e.what === 'plans' ? s.fPlan : s.fShow} />
              <span><b>{e.what === 'plans' ? 'Adăugat în plan' : 'Recomandare afișată'}</b> · {name(e.campaign)}{e.matched.length ? ` · potrivire: ${e.matched.join(', ')}` : ''}</span>
              <time>{ago(e.t)}</time>
            </li>
          ))}
          <li className={s.feedClear}><button onClick={clearAdEvents}>Golește activitatea</button></li>
        </ul>
      )}
    </section>
  )
}

function CardHead({ title, sub }: { title: string; sub?: string }) {
  return <div className={s.cardHead}><h2>{title}</h2>{sub && <p>{sub}</p>}</div>
}

function Kpi({ label, value, delta, color, spark, good }: { label: string; value: string; delta: string; color: string; spark: number[]; good?: boolean }) {
  const max = Math.max(...spark), min = Math.min(...spark)
  const pts = spark.map((v, i) => `${(i / (spark.length - 1)) * 100},${28 - ((v - min) / (max - min || 1)) * 24}`).join(' ')
  return (
    <div className={s.kpi} style={{ '--c': `var(--${color})` } as CSSProperties}>
      <small>{label}</small>
      <strong>{value}</strong>
      <span className={`${s.delta} ${delta.startsWith('+') || good ? s.up : ''}`}>{delta} față de săpt. trecută</span>
      <svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline points={pts} /></svg>
    </div>
  )
}

function WeekChart() {
  const [metric, setMetric] = useState<'impressions' | 'visits'>('impressions')
  const max = Math.max(...WEEK.map(d => d[metric]))
  return (
    <section className={`${s.card} ${s.span2}`}>
      <div className={s.chartHead}>
        <CardHead title="Performanța pe zile" sub="Ultimele 7 zile, toate campaniile" />
        <div className={s.seg} role="tablist">
          <button role="tab" aria-selected={metric === 'impressions'} className={metric === 'impressions' ? s.on : ''} onClick={() => setMetric('impressions')}>Afișări</button>
          <button role="tab" aria-selected={metric === 'visits'} className={metric === 'visits' ? s.on : ''} onClick={() => setMetric('visits')}>Vizite</button>
        </div>
      </div>
      <div className={s.chart} key={metric}>
        {WEEK.map((d, i) => (
          <div key={d.day} className={s.col}>
            <em>{fmt(d[metric])}</em>
            <i style={{ height: `${(d[metric] / max) * 100}%`, '--i': i, '--c': metric === 'impressions' ? 'var(--blue)' : 'var(--yellow)' } as CSSProperties} />
            <span>{d.day}</span>
          </div>
        ))}
      </div>
    </section>
  )
}

function Funnel({ t }: { t: ReturnType<typeof totals> }) {
  const seen = Math.round(t.impressions * 0.62)
  const steps = [
    { label: 'Afișări', value: t.impressions, color: 'var(--blue)' },
    { label: 'Văzute în plan', value: seen, color: 'var(--purple)' },
    { label: 'Adăugate în plan', value: t.plans, color: 'var(--pink)' },
    { label: 'Vizite validate', value: t.visits, color: 'var(--yellow)' },
  ]
  return (
    <section className={`${s.card} ${s.span2}`}>
      <CardHead title="De la afișare la vizită" sub="Vizita se numără doar când omul scanează QR-ul de la tine" />
      <div className={s.funnel}>
        {steps.map((st, i) => (
          <div key={st.label} className={s.fstep} style={{ '--w': `${Math.max(12, (st.value / steps[0].value) * 100)}%`, '--c': st.color, '--i': i } as CSSProperties}>
            <span>{st.label}</span>
            <div className={s.fbar}><i /></div>
            <b>{fmt(st.value)}</b>
            {i > 0 && <em>{((st.value / steps[i - 1].value) * 100).toFixed(1).replace('.', ',')}%</em>}
          </div>
        ))}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Campanii                                                            */
/* ------------------------------------------------------------------ */

function Campaigns({ list, onNew }: { list: Campaign[]; onNew: () => void }) {
  return (
    <div className={s.campaigns}>
      <div className={s.listHead}>
        <div>
          <h1>Campanii</h1>
          <p>{list.filter(c => c.status === 'active').length} active · afișările apar în recomandările din Planificator</p>
        </div>
        <button className={s.primary} onClick={onNew}>+ Campanie nouă</button>
      </div>
      {list.map((c, i) => <CampaignCard key={c.id} c={c} i={i} />)}
    </div>
  )
}

function CampaignCard({ c, i }: { c: Campaign; i: number }) {
  const m = MODES[c.mode]
  const total = c.daily * c.days
  const pct = Math.min(100, Math.round((c.stats.spent / total) * 100))
  const cpv = c.stats.visits ? c.stats.spent / c.stats.visits : estimate(c.mode, c.daily, c.days).costPerVisit
  return (
    <article className={`${s.camp} ${c.status === 'paused' ? s.paused : ''}`} style={{ '--c': `var(--${m.color})`, '--i': i } as CSSProperties}>
      <div className={s.campTop}>
        <div>
          <span className={s.mode}>{m.label}</span>
          <h3>{c.name}</h3>
          <p>{c.offer.title}</p>
        </div>
        <button className={`${s.switch} ${c.status === 'active' ? s.switchOn : ''}`} role="switch" aria-checked={c.status === 'active'} aria-label={c.status === 'active' ? 'Pune pe pauză' : 'Pornește'} onClick={() => toggleCampaign(c.id)}>
          <i />
        </button>
      </div>
      <div className={s.campStats}>
        <div><small>Afișări</small><b>{fmt(c.stats.impressions)}</b></div>
        <div><small>În plan</small><b>{fmt(c.stats.plans)}</b></div>
        <div><small>Vizite</small><b>{fmt(c.stats.visits)}</b></div>
        <div><small>Cost/vizită</small><b>{lei(+cpv.toFixed(2))}</b></div>
      </div>
      <div className={s.budget}>
        <div className={s.budgetBar}><i style={{ width: `${pct}%` }} /></div>
        <span>{lei(Math.round(c.stats.spent))} din {lei(total)} · {c.daily} lei/zi · {c.days} zile</span>
      </div>
      <p className={s.status}>{c.status === 'active' ? <><i className={s.live} />Rulează acum</> : 'Pe pauză'}</p>
    </article>
  )
}
