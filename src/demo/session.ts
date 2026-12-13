import { demoScope, primaryDemo, personFor, passportExample, type DemoPerson } from './people.ts'
import { readLegacy } from '../passport/legacy.ts'

const key = 'nibiru.demo.profile.v1'
const guestKey = 'nibiru.guest.session'
// Only the explicit /start customization flow can open a personal visit.
const personal = 'personal'
function selected() {
  let id: string | null = null
  try { id = sessionStorage.getItem(key) } catch { /* use the default profile */ }
  if (id === personal) return null
  if (personFor(id) || passportExample(id)) return id
  return typeof window === 'undefined' ? null : primaryDemo.id
}
function guest() {
  try {
    const value = localStorage.getItem(guestKey)
    return value && /^[a-f0-9-]{36}$/.test(value) ? value : ''
  } catch { return '' }
}
export function readAnswers(person: DemoPerson) {
  return readLegacy('.' + demoScope(person.id), personFor(person.id)?.answers).answers
}

const selection = selected()
const profile = personFor(selection)
export const activeDemo = profile ? { ...profile, answers: readAnswers(profile) } : null
export const example = passportExample(selection)
export const identity = activeDemo ?? example
export const guestId = identity ? '' : guest()
export const suffix = identity ? '.' + demoScope(identity.id) : guestId ? '.guest.' + guestId : ''
export const scopedKey = (base: string) => base + suffix

// A fresh document also discards pending fetches, photos and component state for the old visitor.
export function switchProfile(person: { id: string } | null, to = '/profile') {
  sessionStorage.removeItem(scopedKey('nibiru.passport.summary.v1'))
  sessionStorage.setItem(key, person?.id ?? personal)
  window.history.replaceState(null, '', '#' + to)
  window.location.reload()
}

export function endSession() {
  // Keep the historical namespace intact. A new guest never inherits its data.
  if (!identity) localStorage.setItem(guestKey, crypto.randomUUID())
  switchProfile(primaryDemo, '/')
}

if (typeof window !== 'undefined') {
  const checkSession = () => {
    if (selected() !== selection ||
        (!identity && guestId !== guest())) window.location.reload()
  }
  window.addEventListener('storage', e => { if (e.key === guestKey || e.key === null) checkSession() })
  window.addEventListener('pageshow', e => { if (e.persisted) checkSession() })
}
