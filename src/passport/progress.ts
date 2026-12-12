import { activeDemo, scopedKey } from '../demo/session.ts'
import { useCallback, useEffect, useRef, useState } from 'react'
import { QUEST_XP } from './rules.ts'
import type { Action, Progress, Result } from './types.ts'
export type { Action, Progress, Result, Stamp, Step, Series } from './types.ts'

const changeKey = scopedKey('nibiru.passport.changed')

function isProgress(data: Progress | null): data is Progress {
  return !!data && Number.isInteger(data.xp) && Number.isInteger(data.coins) &&
    Number.isInteger(data.level) && typeof data.completed === 'boolean' &&
    Array.isArray(data.steps) && Array.isArray(data.purchases) && Array.isArray(data.zones) &&
    Array.isArray(data.stamps) && data.stamps.every(stamp =>
      Object.hasOwn(QUEST_XP, stamp?.id) && typeof stamp?.earnedAt === 'string' && Number.isFinite(Date.parse(stamp.earnedAt)))
}

class ClientError extends Error {}
async function requestProgress(action?: Action): Promise<Result> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 15000)
  try {
    const response = await fetch(action ? '/api/action' : '/api/passport', {
      headers: {
        ...(action && { 'Content-Type': 'application/json' }),
        ...(activeDemo && { 'X-Nibiru-Demo': activeDemo.id }),
      },
      ...(action && { method: 'POST', body: JSON.stringify(action) }),
      cache: 'no-store', credentials: 'same-origin', signal: controller.signal,
    })
    const body = await response.json()
    if (response.ok && body.ok && isProgress(body.data) && (!action || Array.isArray(body.data.awarded))) {
      return { awarded: [], ...body.data }
    }
    if (typeof body.error === 'string') throw new ClientError(body.error)
  } catch (error) {
    if (error instanceof ClientError) throw error
  } finally { window.clearTimeout(timer) }
  throw new Error('Nu am putut verifica progresul. Verifică internetul și încearcă din nou.')
}

// Keep a single initial GET even with React Strict Mode. Web Locks serialize the
// very first cookie assignment across tabs opened together from the QR poster.
let loading: Promise<Progress> | undefined
let saving: Promise<Result> | undefined
export function getProgress(): Promise<Progress> {
  if (saving) return saving.catch(() => getProgress())
  loading ??= (navigator.locks
    ? navigator.locks.request('doctors-passport', () => requestProgress())
    : requestProgress()).finally(() => { loading = undefined })
  return loading
}

export async function sendAction(action: Action): Promise<Result> {
  if (saving) throw new Error('Se salvează deja o acțiune. Încearcă din nou.')
  saving = (async () => {
    if (loading) await loading
    const saved = await requestProgress(action)
    try { localStorage.setItem(changeKey, String(Date.now())) } catch { /* optional */ }
    return saved
  })().finally(() => { saving = undefined })
  return saving
}

export async function claimQuest(id: 'promenada', answer: string) {
  if (answer !== 'promenada-p7x3k9') throw new Error('Cod nerecunoscut. Scanează afișul de pe Promenadă.')
  const saved = await sendAction({ action:'scan', code: answer })
  return { ...saved, awarded:saved.awarded.includes(id) }
}

export function usePassport() {
  const [progress, setProgress] = useState<Progress | null>(null)
  const [error, setError] = useState('')
  const version = useRef(0)
  const invalidate = useCallback(() => { version.current++ }, [])
  const apply = useCallback((next: Progress) => {
    invalidate()
    setProgress(next)
    setError('')
  }, [invalidate])
  const refresh = useCallback(() => {
    if (document.hidden) return
    const seq = ++version.current
    getProgress().then(data => {
      if (seq === version.current) apply(data)
    }).catch(err => {
      if (seq === version.current) setError(err.message)
    })
  }, [apply])
  useEffect(() => {
    const onStorage = (event: StorageEvent) => { if (event.key === changeKey) refresh() }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('pageshow', refresh)
    window.addEventListener('storage', onStorage)
    return () => {
      invalidate()
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('pageshow', refresh)
      window.removeEventListener('storage', onStorage)
    }
  }, [refresh, invalidate])
  return { progress, error, refresh, apply }
}
