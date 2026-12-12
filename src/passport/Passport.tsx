import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router'
import booklet from '../../mockups/pasaport-nibiru.html?raw'
import { personFor } from '../demo/people'
import { activeDemo, scopedKey } from '../demo/session'
import { getVisit, GROUPS, INTERESTS } from '../visit/profile'
import { IcChevronLeft } from '../ui/icons'
import { useT } from '../ui/prefs'
import { usePassport, type Progress } from './progress'
import { QUEST_XP, coinsFor, rankOf } from './rules'
import s from './Passport.module.css'

const answerKey = scopedKey('nibiru.passport.answers.v1')
// Use the booklet's own options to validate messages and stored data against the same catalog.
const catalog = Array.from(
  new DOMParser().parseFromString(booklet, 'text/html').querySelectorAll<HTMLElement>('.chips[data-key]'),
  group => ({ key: group.dataset.key!, options: group.textContent.split(',') }),
)
function validAnswers(value: unknown) {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== catalog.length) return false
  return catalog.every(({ key, options }) => {
    const list = (value as Record<string, unknown>)[key]
    return Array.isArray(list) && list.length <= options.length && new Set(list).size === list.length
      && list.every(item => options.includes(item))
  })
}

// The isolated booklet only receives display fields, never contact data or an account identifier.
function showProfile(frame: HTMLIFrameElement) {
  const visit = getVisit()
  const profile = activeDemo ? {
    name: activeDemo.name, kind: GROUPS[activeDemo.kind], size: activeDemo.size,
    from: activeDemo.planner.from, to: activeDemo.planner.to,
  } : visit && {
    name: 'Vizitator', kind: GROUPS[visit.group], size: visit.size,
    interests: visit.interests.map(key => INTERESTS[key]).join(' · '),
    when: visit.when, from: visit.from, to: visit.to,
  }
  let answers = personFor(activeDemo?.id)?.answers
  try {
    const saved = JSON.parse(localStorage.getItem(answerKey) ?? 'null')
    if (validAnswers(saved)) answers = saved
  } catch { /* Start from the demo or booklet defaults if storage is unavailable. */ }
  // Broad interests must not opt visitors into particular artists, foods or activities.
  if (visit && !answers) answers = { muzica: [], artisti: [], mancare: [], atractii: [], recompense: [], spectacole: [] }
  if (profile || answers) frame.contentWindow?.postMessage({ type: 'passport-profile', profile, answers }, '*')
}

// A sandboxed srcDoc without allow-same-origin has an opaque origin.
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
  useEffect(() => {
    function save(event: MessageEvent) {
      const sender = frame.current?.contentWindow
      if (!sender || event.source !== sender || event.origin !== 'null' || event.data?.type !== 'passport-answers') return
      const { answers } = event.data
      if (!validAnswers(answers)) return
      let ok = false
      try {
        localStorage.setItem(answerKey, JSON.stringify(answers))
        ok = true
      } catch { /* Keep the changes visible and tell the visitor they were not saved. */ }
      sender.postMessage({ type: 'passport-saved', ok }, '*')
    }
    window.addEventListener('message', save)
    return () => window.removeEventListener('message', save)
  }, [])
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
        onLoad={event => {
          showProfile(event.currentTarget)
          showProgress(event.currentTarget, progress)
        }}
      />
    </main>
  )
}
