import { Milestone } from '../adventures/Milestone'
import { levelOf, QUEST_XP } from './rules'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Coins, Zap } from 'lucide-react'
import { usePrefs } from '../ui/prefs'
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

function Mission({ code }: { code?: string }) {
  const en = usePrefs().lang === 'en'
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
        <Link to="/pasaport"><IcChevronLeft size={20} /> {en ? 'Passport' : 'Pașaport'}</Link>
        <span>Demo</span>
      </header>
      <section className={s.ticket} aria-labelledby="mission-title">
        <p className={s.kicker}>{en ? 'Quest 01' : 'Misiunea 01'}</p>
        <h1 id="mission-title">{en ? 'First step on the Promenade' : 'Primul pas pe Promenadă'}</h1>
        <div className={s.message} role="status" aria-atomic="true">
          {state.phase === 'loading' && (en ? 'Loading your passport…' : 'Se încarcă pașaportul…')}
          {state.phase === 'ready' && (code
            ? (en ? 'Confirm your visit to claim the reward.' : 'Confirmă vizita pentru a primi recompensa.')
            : (en ? 'Scan the QR code on the Promenade with your camera, then open the link.' : 'Deschide camera telefonului și scanează codul QR de la standul Promenadei. Atinge linkul afișat.'))}
          {state.phase === 'claiming' && (en ? 'Checking your quest…' : 'Se verifică misiunea…')}
          {state.phase === 'error' && state.message}
          {state.phase === 'done' && <>
            <strong>{en ? (state.awarded ? 'Quest completed!' : 'Already completed.') :
              (state.awarded ? 'Misiune îndeplinită!' : 'Ai finalizat deja misiunea.')}</strong>
            {en ? (state.awarded ? 'You earned 50 XP and 10 coins.' : 'Rewards are issued only once.') :
              (state.awarded ? 'Ai primit 50 XP și 10 monede.' : 'Recompensa se acordă o singură dată.')}
          </>}
        </div>
        <div className={s.reward}>
          <div className={s.kicker}>{en ? (done ? 'Passport balance' : 'Reward') : (done ? 'Total în pașaport' : 'Recompensă')}</div>
          <div className={s.values}>
            <span><Zap aria-hidden="true" size={20} />{done ? state.progress.xp : 50} XP</span>
            <span><Coins aria-hidden="true" size={20} />{done ? state.progress.coins : 10} {en ? 'coins' : 'monede'}</span>
          </div>
        </div>
      </section>
      {canClaim && <button className={s.action} type="button" onClick={claim} disabled={state.phase === 'claiming'}>
        {en ? (state.phase === 'claiming' ? 'Checking…' : 'Claim reward') :
          (state.phase === 'claiming' ? 'Se verifică…' : 'Revendică recompensa')} <IcArrowRight size={20} />
      </button>}
      {state.phase === 'error' && <button type="button" className={s.action} onClick={() => {
        setState({ phase: 'loading' })
        setAttempt(n => n + 1)
      }}>{en ? 'Try again' : 'Încearcă din nou'}</button>}
      {(done || (state.phase === 'ready' && !code)) &&
        <Link className={s.action} to="/pasaport">{en ? 'View passport' : 'Vezi pașaportul'} <IcArrowRight size={20} /></Link>}
    </main>
  )
}

export default function Quest() {
  const { code } = useParams()
  return <Mission key={code} code={code} />
}
