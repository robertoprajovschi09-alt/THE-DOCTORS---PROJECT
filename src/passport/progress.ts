import { identity, guestId, scopedKey } from '../demo/session.ts'
import { useCallback, useEffect, useRef, useState } from 'react'
import { QUEST_XP } from './rules.ts'
import type { Action, Progress, Result } from './types.ts'
export type { Action, Progress, Result, Stamp, Step, Series } from './types.ts'

const changeKey = scopedKey('nibiru.passport.changed')
const summaryKey = scopedKey('nibiru.passport.summary.v1')
type Summary = Pick<Progress, 'xp' | 'level' | 'coins' | 'offer'>
function readSummary(): Summary | null {
  try {
    const row = JSON.parse(sessionStorage.getItem(summaryKey) ?? 'null')
    if (row && [row.xp, row.coins, row.level].every(Number.isInteger)) return row
  } catch { /* A missing cache never implies a zero balance. */ }
  return null
}
let confirmed = readSummary()
export const lastConfirmed = () => confirmed

function isProgress(data: Progress | null): data is Progress {
  return !!data && Number.isInteger(data.xp) && Number.isInteger(data.coins) &&
    Number.isInteger(data.level) && typeof data.completed === 'boolean' &&
    Array.isArray(data.steps) && Array.isArray(data.purchases) && Array.isArray(data.zones) &&
    Array.isArray(data.stamps) && data.stamps.every(stamp =>
      Object.hasOwn(QUEST_XP, stamp?.id) && typeof stamp?.earnedAt === 'string' && Number.isFinite(Date.parse(stamp.earnedAt)))
}

// Older Workers may still send retired reward copy during a rollout.
function message(text: string) {
  if (!/([șşs]tampil|\bstamps?\b|\bvisas?\b|colec[țţt]i|\bbadges?\b)/i.test(text)) return text
  return document.documentElement.lang === 'en' ? 'Check your mission progress.' : 'Verifică progresul misiunii.'
}

class ClientError extends Error {}
async function requestProgress(action?: Action): Promise<Result> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 15000)
  try {
    const response = await fetch(action ? '/api/action' : '/api/passport', {
      headers: {
        ...(action && { 'Content-Type': 'application/json' }),
        ...(identity && { 'X-Nibiru-Demo': identity.id }),
        ...(guestId && { 'X-Nibiru-Guest': guestId }),
      },
      ...(action && { method: 'POST', body: JSON.stringify(action) }),
      cache: 'no-store', credentials: 'same-origin', signal: controller.signal,
    })
    const body = await response.json()
    if (response.ok && body.ok && isProgress(body.data) && (!action || Array.isArray(body.data.awarded))) {
      const result = { awarded: [], ...body.data }
      if (typeof result.message === 'string') result.message = message(result.message)
      const { xp, coins, level, offer } = result
      confirmed = { xp, coins, level, offer }
      try { sessionStorage.setItem(summaryKey, JSON.stringify(confirmed)) } catch { /* In-memory only. */ }
      return result
    }
    if (typeof body.error === 'string') throw new ClientError(message(body.error))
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
  loading ??= (async () => {
    if (navigator.locks) return await navigator.locks.request('doctors-passport', () => requestProgress())
    return await requestProgress()
  })().finally(() => { loading = undefined })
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
