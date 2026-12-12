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

// 100 XP pe nivel. La fiecare 5 niveluri primești o recompensă gratuită (felicitarea mare).
export const XP_PER_LEVEL = 100
export const REWARD_EVERY = 5
export const MILESTONE_REWARDS = ['Acces VIP o seară în Nibiru Arena', 'Tricou NIBIRU ediția 2027', 'Cină pentru doi la Marea', 'Fast-track la toate atracțiile, o zi']

export type Reward = { title: string; source: string; code: string }
export const codeFor = (seed: string) => 'NB-' + [...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36).toUpperCase().slice(0, 6)

/* ---------------- Shop-ul săptămânal (premii de test) ---------------- */
export type ShopItem = { id: string; brand: string; title: string; detail: string; cost: number; stock: number; img?: string; color?: Accent; tag?: string }
export const SHOP: ShopItem[] = [
  { id: 'bunzo', brand: 'Bunzo', title: 'Al doilea burger -50%', detail: 'Big Bunzo + Bunzo Chicken la 34 lei', cost: 60, stock: 24, img: '/media/shop-bunzo.webp', tag: 'Popular' },
  { id: 'crispo', brand: 'Crispo', title: 'Extra Crunch -25%', detail: '8 Crispy Strips + cartofi la 33 lei', cost: 50, stock: 18, img: '/media/shop-crispo.webp' },
  { id: 'luno', brand: 'Luno Pizza & Pasta', title: 'A doua pizza -50%', detail: 'Diavola + Margherita la 58 lei', cost: 90, stock: 9, img: '/media/shop-luno.webp', tag: 'Ultimele bucăți' },
  { id: 'marea', brand: 'Marea', title: 'Calamari crispy -30%', detail: 'Mediterranean special la 34,30 lei', cost: 70, stock: 15, img: '/media/shop-marea.webp' },
  { id: 'solia', brand: 'Solia', title: 'Smoothie gratuit', detail: 'Chicken bowl + tropical smoothie la 42 lei', cost: 80, stock: 21, img: '/media/shop-solia.webp' },
  { id: 'roata', brand: 'NIBIRU', title: 'Tură cu roata panoramică', detail: 'O tură pentru doi, la apus', cost: 120, stock: 30, color: 'blue', tag: 'Experiență' },
  { id: 'arena', brand: 'NIBIRU', title: 'Fast-track Nibiru Arena', detail: 'Intri pe banda rapidă o seară', cost: 220, stock: 6, color: 'purple', tag: 'Experiență' },
  { id: 'tricou', brand: 'NIBIRU', title: 'Tricou NIBIRU 2027', detail: 'Ediție limitată, se ridică de la Info Point', cost: 400, stock: 3, color: 'pink', tag: 'Rar' },
]
/** Shop-ul se schimbă lunea la 00:00. */
export function nextReset(now = new Date()) {
  const d = new Date(now)
  d.setHours(24, 0, 0, 0)
  while (d.getDay() !== 1) d.setDate(d.getDate() + 1)
  return d
}

export type Progress = {
  inNibiru: boolean
  xp: number
  np: number
  done: string[]
  skipped: string[]
  offer: string | null
  active: string | null
  rewards: Reward[]
  bought: string[]
}

const KEY = 'nibiru.adventures'
// Demo: pornești la nivelul 4 (70/100), ca orice prim quest (min. 30 XP) să te ducă la nivelul 5 și la recompensa gratuită.
const START: Progress = { inNibiru: false, xp: 370, np: 180, done: [], skipped: [], offer: null, active: null, rewards: [], bought: [] }

function load(): Progress {
  try {
    const saved = { ...START, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
    // versiunea veche salva recompensele ca text
    saved.rewards = saved.rewards.map((r: Reward | string) => (typeof r === 'string' ? { title: r, source: 'Nivel nou', code: codeFor(r) } : r))
    return saved as Progress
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
  // Recompensa gratuită: doar când treci de un multiplu de 5 (nivelul 5, 10, 15…).
  const milestone = Math.floor(levelOf(xp) / REWARD_EVERY) > Math.floor(levelOf(before.xp) / REWARD_EVERY) ? levelOf(xp) - (levelOf(xp) % REWARD_EVERY) : null
  const reward: Reward | null = milestone
    ? { title: MILESTONE_REWARDS[(milestone / REWARD_EVERY - 1) % MILESTONE_REWARDS.length], source: `Nivel ${milestone}`, code: codeFor(q.id + milestone) }
    : null
  setProgress({
    xp,
    np: before.np + q.np,
    done: [...before.done, q.id],
    skipped: before.skipped.filter(id => id !== q.id),
    active: null,
    offer: null,
    rewards: reward ? [...before.rewards, reward] : before.rewards,
  })
  return { quest: q, fromXp: before.xp, toXp: xp, levelUp, milestone, reward }
}
export type Win = ReturnType<typeof complete>

/** Revendică un premiu din shop cu Nibiru Points. Întoarce recompensa sau null dacă nu se poate. */
export function buy(item: ShopItem) {
  if (state.np < item.cost || state.bought.includes(item.id)) return null
  const reward: Reward = { title: `${item.brand} · ${item.title}`, source: 'Shop săptămânal', code: codeFor(item.id + state.np) }
  setProgress({ np: state.np - item.cost, bought: [...state.bought, item.id], rewards: [...state.rewards, reward] })
  return reward
}
