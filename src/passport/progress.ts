import { useCallback, useEffect, useRef, useState } from 'react'
import { QUEST_XP, type QuestId } from './rules.ts'

export type Stamp = { id: QuestId; earnedAt: string }
export type Progress = {
  xp: number
  coins: number
  level: number
  stamps: Stamp[]
  // The original QR page uses these two fields for Promenada only.
  completed: boolean
  earnedAt: string | null
}
type ClaimResult = Progress & { awarded: boolean }
export class InvalidAnswer extends Error {}
const changeKey = 'nibiru.passport.changed'

function isProgress(data: Progress | null): data is Progress {
  return !!data && Number.isInteger(data.xp) && Number.isInteger(data.coins) &&
    Number.isInteger(data.level) && typeof data.completed === 'boolean' &&
    (data.earnedAt === null || typeof data.earnedAt === 'string') &&
    Array.isArray(data.stamps) && data.stamps.every(stamp =>
      Object.hasOwn(QUEST_XP, stamp?.id) && typeof stamp?.earnedAt === 'string' && Number.isFinite(Date.parse(stamp.earnedAt)))
}

async function requestProgress(id?: QuestId, answer?: string): Promise<Progress & { awarded?: boolean }> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 12000)
  try {
    const response = await fetch(id ? `/api/quests/${id}/claim` : '/api/passport', {
      ...(id && { method: 'POST' }),
      ...(id === 'promenada'
        ? { headers: { 'X-Quest-Code': answer! } }
        : id ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer }) } : {}),
      cache: 'no-store', credentials: 'same-origin', signal: controller.signal,
    })
    if (response.status === 401) throw new Error('Redeschide pașaportul în același browser cu modulele cookie activate.')
    if (response.status === 400) {
      if (id === 'promenada') throw new Error('Cod nerecunoscut. Scanează din nou codul QR de la stand.')
      throw new InvalidAnswer('Răspuns incorect. Încearcă din nou.')
    }
    if (response.ok) {
      const result = await response.json()
      if (result.ok && isProgress(result.data) && (!id ||
        (typeof result.data.awarded === 'boolean' && result.data.stamps.some((s: Stamp) => s.id === id)))) return result.data
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'Error') throw error
  } finally {
    window.clearTimeout(timer)
  }
  throw new Error('Nu am putut verifica progresul. Verifică internetul și încearcă din nou.')
}

// Keep a single initial GET even with React Strict Mode. Web Locks serialize the
// very first cookie assignment across tabs opened together from the QR poster.
let loading: Promise<Progress> | undefined
let saving: Promise<ClaimResult> | undefined
export function getProgress(): Promise<Progress> {
  if (saving) return saving.catch(() => getProgress())
  loading ??= (navigator.locks
    ? navigator.locks.request('doctors-passport', () => requestProgress())
    : requestProgress()).finally(() => { loading = undefined })
  return loading
}

export async function claimQuest(id: QuestId, answer: string): Promise<ClaimResult> {
  if (id === 'promenada' && !/^[a-z0-9-]{1,64}$/.test(answer)) {
    throw new Error('Cod nerecunoscut. Scanează din nou codul QR de la stand.')
  }
  if (saving) throw new Error('Se salvează deja o misiune. Încearcă din nou.')
  saving = (async () => {
    if (loading) await loading
    const saved = await requestProgress(id, answer) as ClaimResult
    // Signal other tabs without storing the balance or any passport identifier.
    try { localStorage.setItem(changeKey, String(Date.now())) } catch { /* optional */ }
    return saved
  })().finally(() => { saving = undefined })
  return saving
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
