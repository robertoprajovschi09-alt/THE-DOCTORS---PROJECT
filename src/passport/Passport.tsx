import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router'
import booklet from '../../mockups/pasaport-nibiru.html?raw'
import { IcChevronLeft } from '../ui/icons'
import { useT } from '../ui/prefs'
import { usePassport, type Progress } from './progress'
import { QUEST_XP, coinsFor, rankOf } from './rules'
import s from './Passport.module.css'

// The sandboxed srcDoc has an opaque origin. Send only the public reward display.
function showProgress(frame: HTMLIFrameElement | null, progress: Progress | null) {
  if (!progress) return
  const { xp, coins } = progress
  const { level, name: rank, target, percent } = rankOf(xp)
  const stamps = progress.stamps.map(({ id, earnedAt }) => ({
    id, earnedAt, xp: QUEST_XP[id], coins: coinsFor(QUEST_XP[id]),
  }))
  frame?.contentWindow?.postMessage({ type: 'passport-progress', xp, coins, level, rank, target, percent, stamps }, '*')
}

export default function Passport() {
  const t = useT()
  const frame = useRef<HTMLIFrameElement>(null)
  const { state } = useLocation()
  const back = state?.fromVouchers ? { to: '/profile/vouchers', text: 'Vouchere' }
    : state?.fromQuests ? { to: '/adventures', text: 'Quests' }
    : { to: '/profile', text: t('profile') }
  const { progress, error, refresh } = usePassport()
  useEffect(() => { showProgress(frame.current, progress) }, [progress])
  return (
    <main className={s.page}>
      <header className={s.header}>
        <Link className={s.back} to={back.to}>
          <IcChevronLeft size={20} />
          {back.text}
        </Link>
        {error ? <button className={s.retry} onClick={refresh}>Reîncearcă</button>
          : <span className={s.total} role="status">{progress ? `${progress.xp} XP · ${progress.coins} monede` : 'Se încarcă…'}</span>}
        <Link className={s.mission} to="/misiune">{progress?.completed ? 'Ștampilă' : 'Misiune'}</Link>
      </header>
      <iframe
        className={s.book}
        title="Pașaportul tău Nibiru · Demo"
        lang="ro"
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
        srcDoc={booklet}
        ref={frame}
        onLoad={() => showProgress(frame.current, progress)}
      />
    </main>
  )
}
