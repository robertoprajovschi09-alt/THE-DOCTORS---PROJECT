export type Progress = { xp: number; coins: number; completed: boolean; earnedAt: string | null }
type ClaimResult = Progress & { awarded: boolean }

async function requestProgress(code?: string): Promise<Progress & { awarded?: boolean }> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 10000)
  try {
    const response = await fetch(code === undefined ? '/api/passport' : '/api/quests/promenada/claim', {
      method: code === undefined ? 'GET' : 'POST',
      headers: code === undefined ? {} : { 'X-Quest-Code': code },
      cache: 'no-store', credentials: 'same-origin', signal: controller.signal,
    })
    if (response.status === 400) throw new Error('Cod nerecunoscut. Scanează din nou codul QR de la stand.')
    if (response.status === 401) throw new Error('Redeschide pașaportul în același browser cu modulele cookie activate.')
    if (response.ok) {
      const { ok, data } = await response.json()
      if (ok && Number.isInteger(data?.xp) && Number.isInteger(data?.coins)
        && typeof data?.completed === 'boolean' && (data.earnedAt === null || typeof data.earnedAt === 'string')
        && (code === undefined || typeof data.awarded === 'boolean')) return data
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'Error') throw error
  } finally {
    window.clearTimeout(timer)
  }
  throw new Error('Nu am putut verifica progresul. Încearcă din nou.')
}

// Share overlapping reads so an empty browser receives just one passport cookie.
let loading: Promise<Progress> | undefined
export function getProgress(): Promise<Progress> {
  loading ??= requestProgress().finally(() => { loading = undefined })
  return loading
}
export async function claimQuest(code: string): Promise<ClaimResult> {
  if (!/^[a-z0-9-]{1,64}$/.test(code)) throw new Error('Cod nerecunoscut. Scanează din nou codul QR de la stand.')
  return await requestProgress(code) as ClaimResult
}
