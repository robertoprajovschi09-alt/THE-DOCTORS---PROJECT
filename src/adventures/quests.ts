import { useSyncExternalStore } from 'react'

// Cele 5 misiuni din demo (context proiect, secțiunea 6). Locurile și parolele sunt fictive.
export type Accent = 'pink' | 'yellow' | 'blue' | 'purple'
export type Quest = {
  id: string
  kind: 'qr' | 'text' | 'gps' | 'cod' | 'alegere'
  tag: string
  title: string
  text: string
  place: string
  zone: string
  why: string
  xp: number
  np: number
  color: Accent
  stamp: string
  sponsor?: { name: string; offer: string }
  answers?: string[]
  options?: string[]
  correct?: number
}

export const QUESTS: Quest[] = [
  {
    id: 'luno', kind: 'qr', tag: 'Scanează', color: 'pink', stamp: 'Luno',
    title: 'Limonada de la capătul Promenadei',
    text: 'Mergi la Luno Bistro, în capătul sudic al Promenadei, și scanează codul QR de pe bar.',
    place: 'Luno Bistro', zone: 'Promenada Sud', why: 'Zonă liniștită acum · 4 min pe jos',
    xp: 50, np: 30, answers: ['LUNO27'],
    sponsor: { name: 'Luno Bistro', offer: '-20% la limonade, doar azi' },
  },
  {
    id: 'roata', kind: 'text', tag: 'Ghicitoare', color: 'yellow', stamp: 'Roata',
    title: 'Ghicitoarea de deasupra festivalului',
    text: 'Mă învârt fără să plec, te urc fără să zbori și-ți arăt tot NIBIRU de sus. Ce sunt?',
    place: 'Parcul de distracții', zone: 'Parc', why: 'Ai bifat „Roata panoramică” în pașaport',
    xp: 40, np: 20, answers: ['roata', 'roata panoramica', 'roata mare', 'ochiul'],
  },
  {
    id: 'hype', kind: 'gps', tag: 'Check-in', color: 'blue', stamp: 'Hype Play',
    title: 'Fii în Hype Play înainte de 20:00',
    text: 'Ajungi în zona Hype Play înainte să înceapă concertul. Misiunea se bifează singură când intri în zonă.',
    place: 'Hype Play', zone: 'Hype Play', why: 'Concert la 20:00 · zonă pe jumătate goală',
    xp: 60, np: 40,
  },
  {
    id: 'parola', kind: 'cod', tag: 'Parola zilei', color: 'purple', stamp: 'Berăria',
    title: 'Parola barmanului',
    text: 'Cere-i barmanului de la Berăria Nibiru parola zilei și scrie-o aici.',
    place: 'Berăria Nibiru', zone: 'Berăria', why: 'Scena live începe în 30 de minute',
    xp: 50, np: 30, answers: ['ORBITA'],
  },
  {
    id: 'quiz', kind: 'alegere', tag: 'Quiz', color: 'pink', stamp: 'Arena',
    title: 'Quiz rapid despre NIBIRU',
    text: 'Cum se numește clubul de noapte din NIBIRU care se laudă că e cel mai mare din lume?',
    place: 'De oriunde', zone: 'Oriunde', why: 'Se face din loc, în 10 secunde',
    xp: 30, np: 15, options: ['Hype Play', 'Nibiru Arena', 'The Fool'], correct: 1,
  },
]

// Pragul de nivel: în demo, 100 XP pe nivel, iar recompensa vine la fiecare nivel nou.
export const XP_PER_LEVEL = 100
export const REWARDS = ['Limonadă gratis la Luno', 'Tură gratis cu roata panoramică', 'Intrare gratis la Hype Play', 'Shot de espresso la Berărie']

export type Progress = {
  inNibiru: boolean
  xp: number
  np: number
  done: string[]
  skipped: string[]
  offer: string | null
  active: string | null
  rewards: string[]
}

const KEY = 'nibiru.adventures'
const START: Progress = { inNibiru: false, xp: 60, np: 120, done: [], skipped: [], offer: null, active: null, rewards: [] }

function load(): Progress {
  try {
    return { ...START, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return START
  }
}

let state = load()
const listeners = new Set<() => void>()

export function setProgress(patch: Partial<Progress>) {
  state = { ...state, ...patch }
  localStorage.setItem(KEY, JSON.stringify(state))
  listeners.forEach(l => l())
}
export function resetProgress() {
  localStorage.removeItem(KEY)
  state = START
  listeners.forEach(l => l())
}
export function useProgress() {
  return useSyncExternalStore(l => (listeners.add(l), () => listeners.delete(l)), () => state)
}

export const levelOf = (xp: number) => Math.floor(xp / XP_PER_LEVEL) + 1
export const byId = (id: string | null) => QUESTS.find(q => q.id === id) ?? null

/** Următorul quest: întâi cele neîncepute, apoi cele refuzate. null când s-au terminat toate. */
export function nextQuest(p: Progress) {
  const open = QUESTS.filter(q => !p.done.includes(q.id))
  return open.find(q => !p.skipped.includes(q.id)) ?? open[0] ?? null
}

/** Compară răspunsul fără diacritice, majuscule și spații. */
export const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
export const isRight = (q: Quest, answer: string) => (q.answers ?? []).some(a => norm(a) === norm(answer))

/** Bifează questul și întoarce ce s-a câștigat (pentru felicitare). */
export function complete(q: Quest) {
  const before = state
  const xp = before.xp + q.xp
  const levelUp = levelOf(xp) > levelOf(before.xp)
  const reward = levelUp ? REWARDS[before.rewards.length % REWARDS.length] : null
  setProgress({
    xp,
    np: before.np + q.np,
    done: [...before.done, q.id],
    skipped: before.skipped.filter(id => id !== q.id),
    active: null,
    offer: null,
    rewards: reward ? [...before.rewards, reward] : before.rewards,
  })
  return { quest: q, fromXp: before.xp, toXp: xp, levelUp, reward }
}
export type Win = ReturnType<typeof complete>
