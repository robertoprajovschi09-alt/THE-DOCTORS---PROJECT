import { personFor, type DemoPerson } from './people.ts'

const key = 'nibiru.demo.profile.v1'
function selected() {
  try { return personFor(sessionStorage.getItem(key)) } catch { return null }
}
export function readAnswers(person: DemoPerson) {
  try {
    const saved = JSON.parse(localStorage.getItem('nibiru.passport.answers.v1.' + person.id) ?? 'null')
    if (saved && Object.keys(person.answers).every(k =>
      Array.isArray(saved[k]) && saved[k].length <= 50 &&
      saved[k].every((v: unknown) => typeof v === 'string' && v.length <= 100))) return saved as DemoPerson['answers']
  } catch { /* Start from the supplied demo preferences. */ }
  return person.answers
}

const profile = selected()
export const activeDemo = profile ? { ...profile, answers: readAnswers(profile) } : null
export const scopedKey = (base: string) => activeDemo ? base + '.' + activeDemo.id : base

// A fresh document also discards pending fetches, photos and component state for the old visitor.
export function switchProfile(person: DemoPerson | null, to: '/profile' | '/start' = '/profile') {
  if (person) sessionStorage.setItem(key, person.id)
  else sessionStorage.removeItem(key)
  window.history.replaceState(null, '', '#' + to)
  window.location.reload()
}
