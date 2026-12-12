import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import booklet from '../../mockups/pasaport-nibiru.html?raw'
import { IcChevronLeft } from '../ui/icons'
import { useT } from '../ui/prefs'
import { getProgress, type Progress } from './progress'
import s from './Passport.module.css'

// The sandboxed srcDoc has an opaque origin. Send only the public reward display.
function showProgress(frame: HTMLIFrameElement | null, progress: Progress | null) {
  if (progress) frame?.contentWindow?.postMessage({ type: 'passport-progress', ...progress }, '*')
}

export default function Passport() {
  const t = useT()
  const frame = useRef<HTMLIFrameElement>(null)
  const [progress, setProgress] = useState<Progress | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let current = true
    function refresh() {
      if (document.hidden) return
      getProgress().then(data => {
        if (!current) return
        setProgress(data)
        setFailed(false)
        showProgress(frame.current, data)
      }).catch(() => { if (current) setFailed(true) })
    }
    refresh()
    // Phone cameras often open a second tab when scanning a QR code.
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      current = false
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }, [attempt])
  return (
    <main className={s.page}>
      <header className={s.header}>
        <Link className={s.back} to="/profile">
          <IcChevronLeft size={20} />
          {t('profile')}
        </Link>
        {failed ? <button className={s.retry} onClick={() => { setFailed(false); setAttempt(n => n + 1) }}>Reîncearcă</button>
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
