import { Milestone } from '../adventures/Milestone'
import { levelOf, QUEST_XP } from './rules'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Coins, Zap } from 'lucide-react'
import { IcArrowRight, IcChevronLeft } from '../ui/icons'
import { claimQuest, getProgress, type Progress } from './progress'
import s from './Quest.module.css'

type State =
  | { phase: 'loading' | 'ready' | 'claiming' }
  | { phase: 'error'; message: string }
  | { phase: 'done'; progress: Progress; awarded: boolean }

function failure(error: unknown): State {
  return { phase: 'error', message: error instanceof Error ? error.message : 'Conexiunea s-a întrerupt. Verifică internetul.' }
}

function PromenadeStamp({ earned }: { earned: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 180 180" className={earned ? s.earned : s.outline}>
      <defs>
        <path id="promenade-top" d="M22 90a68 68 0 0 1 136 0" />
        <path id="promenade-bottom" d="M12 90a78 78 0 0 0 156 0" />
      </defs>
      <g fill="none" stroke="currentColor">
        <circle cx="90" cy="90" r="87" strokeWidth="2.5" />
        <circle cx="90" cy="90" r="82" strokeDasharray="1.2 3" />
        <circle cx="90" cy="90" r="60" />
        <circle cx="90" cy="81" r="35" strokeWidth="2.5" />
        {Array.from({ length: 12 }, (_, i) =>
          <g key={i} transform={`rotate(${i * 30} 90 81)`}>
            <path d="M90 81V46" />
            <circle cx="90" cy="43" r="3" fill="currentColor" />
          </g>
        )}
        <g strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="m71 122 19-41 19 41m-60 0h82" />
          <path d="M62 131q7-4 14 0t14 0 14 0 14 0" />
        </g>
      </g>
      <g fill="currentColor" textAnchor="middle">
        <text><textPath href="#promenade-top" startOffset="50%">PROMENADA</textPath></text>
        <text><textPath href="#promenade-bottom" startOffset="50%">COSTINEȘTI</textPath></text>
        <path d="m19 83 2 6 6 2-6 2-2 6-2-6-6-2 6-2zm142 0 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />
        <circle cx="90" cy="81" r="6" />
        {earned && <g>
          <circle cx="145" cy="145" r="22" stroke="#18121c" strokeWidth="4" />
          <path d="m135 145 7 7 13-15" stroke="#18121c" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>}
      </g>
    </svg>
  )
}

function Mission({ code }: { code?: string }) {
  const [state, setState] = useState<State>({ phase: 'loading' })
  const [gift, setGift] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    getProgress().then(progress => {
      if (current) setState(progress.completed ? { phase: 'done', progress, awarded: false } : { phase: 'ready' })
    }).catch(error => {
      if (current) setState(failure(error))
    })
    return () => { current = false }
  }, [attempt])

  async function claim() {
    if (!code || state.phase !== 'ready') return
    setState({ phase: 'claiming' })
    try {
      const progress = await claimQuest('promenada', code)
      setState({ phase: 'done', progress, awarded: progress.awarded })
      setGift(progress.awarded && progress.level === 5 && levelOf(progress.xp - QUEST_XP.promenada) < 5)
    } catch (error) {
      setState(failure(error))
    }
  }

  const done = state.phase === 'done'
  const canClaim = code && (state.phase === 'ready' || state.phase === 'claiming')
  return (
    <main className={s.page}>
      {gift && <Milestone apply={progress => setState({ phase: 'done', progress, awarded: true })} onClose={() => setGift(false)} />}
      <header className={s.header}>
        <Link to="/pasaport"><IcChevronLeft size={20} /> Pașaport</Link>
        <span>Demo</span>
      </header>
      <section className={s.ticket} aria-labelledby="mission-title">
        <p className={s.kicker}>Misiunea 01</p>
        <h1 id="mission-title">Primul pas pe Promenadă</h1>
        <PromenadeStamp earned={done} />
        <div className={s.message} role="status" aria-atomic="true">
          {state.phase === 'loading' && 'Se încarcă pașaportul…'}
          {state.phase === 'ready' && (code
            ? 'Confirmă vizita pentru a primi ștampila în pașaport.'
            : 'Deschide camera telefonului și scanează codul QR de la standul Promenadei. Atinge linkul afișat.')}
          {state.phase === 'claiming' && 'Se verifică misiunea…'}
          {state.phase === 'error' && state.message}
          {state.phase === 'done' && <>
            <strong>{state.awarded ? 'Misiune îndeplinită!' : 'Ai deja această ștampilă.'}</strong>
            {state.awarded ? 'Ai primit 50 XP și 10 monede.' : 'Recompensa se acordă o singură dată.'}
          </>}
        </div>
        <div className={s.reward}>
          <div className={s.kicker}>{done ? 'Total în pașaport' : 'Recompensă'}</div>
          <div className={s.values}>
            <span><Zap aria-hidden="true" size={20} />{done ? state.progress.xp : 50} XP</span>
            <span><Coins aria-hidden="true" size={20} />{done ? state.progress.coins : 10} monede</span>
          </div>
        </div>
      </section>
      {canClaim && <button className={s.action} type="button" onClick={claim} disabled={state.phase === 'claiming'}>
        {state.phase === 'claiming' ? 'Se verifică…' : 'Revendică recompensa'} <IcArrowRight size={20} />
      </button>}
      {state.phase === 'error' && <button type="button" className={s.action} onClick={() => {
        setState({ phase: 'loading' })
        setAttempt(n => n + 1)
      }}>Încearcă din nou</button>}
      {(done || (state.phase === 'ready' && !code)) &&
        <Link className={s.action} to="/pasaport">Vezi pașaportul <IcArrowRight size={20} /></Link>}
    </main>
  )
}

export default function Quest() {
  const { code } = useParams()
  return <Mission key={code} code={code} />
}
