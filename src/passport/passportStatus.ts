import { scopedKey } from '../demo/session'

// Unde se salvează răspunsurile pașaportului (același loc pe care îl citește pagina pașaportului).
export const ANSWERS_KEY = 'nibiru.passport.answers.v1'
export const OTHER_KEY = 'nibiru.passport.other.v1'

/** Pașaportul e creat dacă există răspunsuri salvate pentru acest vizitator. */
export function hasPassport() {
  try { return !!localStorage.getItem(scopedKey(ANSWERS_KEY)) } catch { return true }
}
