import { useEffect, useState } from 'react'
import { CircleCheck, CircleAlert, LoaderCircle, RefreshCw } from 'lucide-react'
import styles from './Home.module.css'

type Status = 'checking' | 'online' | 'failed'

export default function Home() {
  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState<Status>('checking')

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    const timeout = window.setTimeout(() => controller.abort(), 8000)

    async function check() {
      try {
        const response = await fetch('/api/health', {
          cache: 'no-store',
          signal: controller.signal,
        })
        if (!response.ok) throw new Error('HTTP ' + response.status)
        const data = await response.json()
        const valid = data?.ok === true && data.service === 'the-doctors'
          && typeof data.time === 'string' && Number.isFinite(Date.parse(data.time))
        if (active) setStatus(valid ? 'online' : 'failed')
      } catch {
        if (active) setStatus('failed')
      } finally {
        window.clearTimeout(timeout)
      }
    }

    void check()
    return () => {
      active = false
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [attempt])

  const busy = status === 'checking'
  const online = status === 'online'
  const Icon = busy ? LoaderCircle : online ? CircleCheck : CircleAlert

  return (
    <main className={styles.page}>
      <div className={styles.wrap}>
        <header className={styles.brand}>
          <div className={styles.team}>
            <span className={styles.cross} aria-hidden="true" />
            The Doctors
          </div>
          <span className={styles.meta}>Hackstage 2026</span>
        </header>
        <section className={styles.ticket} aria-label="Demo Pașaport">
          <div className={styles.art}>
            <div className={styles.line}>
              <span>Demo</span>
              <span>Test 01</span>
            </div>
            <h1>Pașaport</h1>
            <svg viewBox="0 0 360 142" aria-hidden="true" className={styles.orbit}>
              <g transform="translate(180 71) rotate(-13)" fill="none" stroke="currentColor">
                {Array.from({ length: 14 }, (_, i) => (
                  <ellipse key={i} rx={144 - i * 6} ry={41 + i * 1.65} strokeWidth="1.25" />
                ))}
                <circle r="42" fill="currentColor" />
                <circle r="7" cx="105" cy="-27" fill="currentColor" />
              </g>
            </svg>
          </div>
          <div className={styles.stub}>
            <div role="status" aria-live="polite" aria-atomic="true" className={styles.status}>
              <Icon size={28} aria-hidden="true" className={busy ? styles.spin : online ? styles.good : styles.bad} />
              <div>
                <h2>{busy ? 'Verificăm conexiunea' : online ? 'Conexiune activă' : 'Conexiune eșuată'}</h2>
                <p>{busy ? 'Așteptăm răspunsul serverului.' : online ? 'Aplicația comunică cu serverul.' : 'Verifică internetul și încearcă din nou.'}</p>
              </div>
            </div>
            <button type="button" disabled={busy} onClick={() => {
              setStatus('checking')
              setAttempt(n => n + 1)
            }}>
              <RefreshCw size={17} aria-hidden="true" />
              {busy ? 'Se verifică…' : online ? 'Verifică din nou' : 'Reîncearcă'}
            </button>
          </div>
        </section>
      </div>
    </main>
  )
}
