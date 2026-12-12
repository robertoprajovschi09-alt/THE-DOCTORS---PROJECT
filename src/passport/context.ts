import { useEffect, useReducer } from 'react'
import { activeDemo, example, identity, suffix } from '../demo/session'
import { useVisit, visitPerson } from '../visit/profile'
import { exampleAnswers, localDay, priorities, readPreferences, readToday, visitGroup } from './experiences'

export function usePassportContext() {
  const visit = useVisit()
  const [, refresh] = useReducer(n => n + 1, 0)
  const day = localDay()
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key.startsWith('nibiru.passport.') || e.key.startsWith('nibiru.experiences.')) refresh()
    }
    // Re-evaluate the visit at the next Romanian date boundary, including DST changes.
    let low = Date.now(), high = low + 26 * 3600000
    while (high - low > 250) {
      const mid = Math.floor((high + low) / 2)
      if (localDay(mid) === day) low = mid
      else high = mid
    }
    const timer = window.setTimeout(refresh, Math.max(50, high - Date.now()))
    window.addEventListener('storage', onStorage)
    window.addEventListener('pageshow', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('pageshow', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [day])
  const preferences = readPreferences(suffix, identity ? exampleAnswers[identity.id] : undefined)
  const today = readToday(suffix, visit)
  const group = today.group ?? visitGroup(visit) ?? preferences.group[0]
  const size = today.size ?? visit?.size ?? activeDemo?.size ?? example?.confirmedSize
  return { preferences, group, size, today, visit, refresh, day }
}

export function useQuestProfile() {
  const { preferences, group, size, visit, day, refresh } = usePassportContext()
  const original = activeDemo ?? (visit && visitPerson(visit))
  const quests = priorities(group, preferences.interests, original?.quests)
  const person = original || identity || quests.length ? {
    name: identity?.name ?? group ?? 'Vizitator', quests,
  } : null
  return { person, original, visit, size, day, refresh }
}
