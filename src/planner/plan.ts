import { useSyncExternalStore } from 'react'

// Planificatorul Nibiru: 6 întrebări → un plan de zi. Locurile, orele și prețurile sunt fictive.
export type Option = { id: string; label: string }
export type Question = { id: Exclude<keyof Answers, 'from' | 'to' | 'other'>; title: string; multi?: boolean; options: Option[] }

export const QUESTIONS: Question[] = [
  {
    id: 'time', title: 'În ce interval orar estimezi că vei fi la Nibiru?',
    options: [{ id: 'a', label: '14:00 – 18:00' }, { id: 'b', label: '18:00 – 22:00' }, { id: 'c', label: '22:00 – închidere' }, { id: 'd', label: 'Alt interval' }],
  },
  {
    id: 'budget', title: 'Ce buget ai pregătit pentru experiența ta la Nibiru?',
    options: [{ id: 'a', label: 'Sub 200 lei' }, { id: 'b', label: '200 – 500 lei' }, { id: 'c', label: 'Peste 500 lei' }, { id: 'd', label: 'Alt buget' }],
  },
  {
    id: 'company', title: 'Cu cine vii la Nibiru?',
    options: [{ id: 'a', label: 'Singur' }, { id: 'b', label: 'Cu familia sau partenerul/partenera' }, { id: 'c', label: 'Cu gașca de prieteni' }, { id: 'd', label: 'Altă variantă' }],
  },
  {
    id: 'avoid', multi: true, title: 'Ce ai prefera să evităm atunci când îți construim planul?',
    options: [{ id: 'a', label: 'Să pierd timp la cozi sau în zone aglomerate' }, { id: 'b', label: 'Să mă plimb inutil între activități și zone' }, { id: 'c', label: 'Să am un program prea încărcat' }, { id: 'd', label: 'Altceva' }],
  },
  {
    id: 'wish', title: 'Există ceva ce ți-ai dori în mod special să faci la Nibiru?',
    options: [{ id: 'a', label: 'Să descopăr cât mai multe experiențe' }, { id: 'b', label: 'Să particip la activități și provocări' }, { id: 'c', label: 'Să mă bucur de festival fără un program strict' }, { id: 'd', label: 'Altceva' }],
  },
]

export type Answers = {
  from: string | null // YYYY-MM-DD
  to: string | null
  time: string[]
  budget: string[]
  company: string[]
  avoid: string[]
  wish: string[]
  other: Partial<Record<Question['id'], string>> // textul de la „scrie tu”
}
export const EMPTY: Answers = { from: null, to: null, time: [], budget: [], company: [], avoid: [], wish: [], other: {} }

/* ---------------- Planul ---------------- */

type Spot = { place: string; zone: string; what: string; cost: number; min: number; slot: 'a' | 'b' | 'c'; tags: string[] }
// zone: N (nord: Arena, Muzeu), C (centru: Promenada, Berăria), S (sud: Hype Play, Parc, Luno)
const SPOTS: Spot[] = [
  { place: 'Muzeul Planetelor', zone: 'N', what: 'Turul planetelor, cu proiecții imersive', cost: 45, min: 60, slot: 'a', tags: ['calm', 'family'] },
  { place: 'Hype Play', zone: 'S', what: 'VR, role și provocări pe echipe', cost: 60, min: 75, slot: 'a', tags: ['active', 'friends', 'family'] },
  { place: 'Luno Bistro', zone: 'S', what: 'Prânz pe terasa din capătul Promenadei', cost: 70, min: 50, slot: 'a', tags: ['food', 'calm'] },
  { place: 'Roata panoramică', zone: 'S', what: 'O tură cu tot festivalul la picioare', cost: 30, min: 25, slot: 'a', tags: ['family', 'calm'] },
  { place: 'Parcul de distracții', zone: 'S', what: 'Carusele și tiroliana, cât e încă lumină', cost: 55, min: 60, slot: 'b', tags: ['active', 'friends', 'family'] },
  { place: 'Berăria Nibiru', zone: 'C', what: 'Cină și concert live pe scena berăriei', cost: 90, min: 90, slot: 'b', tags: ['food', 'friends'] },
  { place: 'Promenada Nibiru', zone: 'C', what: 'Street food și plimbare la apus', cost: 40, min: 45, slot: 'b', tags: ['food', 'calm', 'family'] },
  { place: 'Padel', zone: 'S', what: 'Un meci de padel pe terenurile de lângă Hype Play', cost: 80, min: 60, slot: 'b', tags: ['active', 'friends'] },
  { place: 'The Fool', zone: 'C', what: 'Stand-up comedy', cost: 60, min: 75, slot: 'c', tags: ['calm', 'friends'] },
  { place: 'Nibiru Arena', zone: 'N', what: 'Headliner-ul serii, în cel mai mare club de noapte', cost: 120, min: 150, slot: 'c', tags: ['friends', 'adult'] },
  { place: 'Promenada de noapte', zone: 'C', what: 'Promenada cu lumini și DJ pe plajă', cost: 30, min: 60, slot: 'c', tags: ['calm', 'family'] },
]

export type Stop = { time: string; place: string; what: string; cost: number; note?: string }
export type Plan = { stops: Stop[]; total: number; limit: number | null; tips: string[] }

const START = { a: 14 * 60, b: 18 * 60, c: 22 * 60, d: 16 * 60 }
const LIMIT: Record<string, number | null> = { a: 200, b: 500, c: null, d: null }
const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

export function buildPlan(a: Answers): Plan {
  const time = (a.time[0] ?? 'b') as keyof typeof START
  const company = a.company[0]
  const avoid = new Set(a.avoid)
  const wish = a.wish[0]
  // „Scrie tu”: luăm prima oră din interval („15:30 – 20”) și prima sumă din buget („300 lei”).
  const ownHour = /(\d{1,2})(?::(\d{2}))?/.exec(a.other.time ?? '')
  const ownStart = ownHour && +ownHour[1] < 24 ? +ownHour[1] * 60 + +(ownHour[2] ?? 0) : null
  const ownBudget = /\d+/.exec(a.other.budget ?? '')
  const limit = a.budget[0] === 'd' ? (ownBudget ? +ownBudget[0] : null) : LIMIT[a.budget[0] ?? 'c'] ?? null

  // Câte opriri: mai puține dacă nu vrea program încărcat sau vrea libertate, mai multe dacă vrea să descopere.
  let count = 4
  if (avoid.has('c') || wish === 'c') count = 3
  else if (wish === 'a') count = 5

  const startAt = time === 'd' ? ownStart ?? START.d : START[time]
  const first = startAt < 18 * 60 ? 'a' : startAt < 22 * 60 ? 'b' : 'c'
  const slots = [first, first === 'a' ? 'b' : 'c']
  const want = (sp: Spot) =>
    (company === 'b' && sp.tags.includes('family') ? 2 : 0) +
    (company === 'c' && sp.tags.includes('friends') ? 2 : 0) +
    (company === 'a' && sp.tags.includes('calm') ? 1 : 0) +
    (wish === 'b' && sp.tags.includes('active') ? 2 : 0) +
    (wish === 'c' && sp.tags.includes('calm') ? 2 : 0) +
    (sp.slot === slots[0] ? 3 : 0)

  let pool = SPOTS.filter(sp => slots.includes(sp.slot) && !(company === 'b' && sp.tags.includes('adult')))
  pool.sort((x, y) => want(y) - want(x) || x.cost - y.cost)

  // Fără drumuri inutile: rămânem în zona primei opriri cât se poate.
  if (avoid.has('b') && pool.length) {
    const zone = pool[0].zone
    pool = [...pool.filter(sp => sp.zone === zone), ...pool.filter(sp => sp.zone !== zone)]
  }

  const picked: Spot[] = []
  let total = 0
  for (const sp of pool) {
    if (picked.length === count) break
    if (limit !== null && total + sp.cost > limit) continue
    picked.push(sp)
    total += sp.cost
  }
  // Ordinea zilei: întâi după intervalul orar, apoi după zonă, ca să nu traverseze festivalul de colo-colo.
  picked.sort((x, y) => x.slot.localeCompare(y.slot) || x.zone.localeCompare(y.zone))

  let clock = startAt
  const stops: Stop[] = picked.map((sp, i) => {
    let note: string | undefined
    if (avoid.has('a') && i === 0) note = 'Ajungi înainte de val: coada e cea mai mică acum'
    else if (avoid.has('b') && i > 0 && sp.zone === picked[i - 1].zone) note = 'La 2 minute de oprirea anterioară'
    if (wish === 'b' && i === 1) note = 'Aici ai și un quest Adventures'
    const stop = { time: hhmm(clock), place: sp.place, what: sp.what, cost: sp.cost, note }
    clock += sp.min + (avoid.has('c') || wish === 'c' ? 30 : 15)
    return stop
  })

  const tips: string[] = []
  if (avoid.has('a')) tips.push('Îți trimitem o notificare dacă zona următoare se aglomerează.')
  if (avoid.has('c') || wish === 'c') tips.push('Am lăsat pauze între opriri, ca să nu alergi după program.')
  if (company === 'b') tips.push('Toate opririle sunt potrivite și pentru familie.')
  if (wish === 'b') tips.push('Deschide tab-ul Quests când ajungi: ai misiuni lângă opririle tale.')
  return { stops, total, limit, tips }
}

/* ---------------- Starea salvată ---------------- */

export type Saved = { answers: Answers; plan: Plan } | null
const KEY = 'nibiru.planner'
let saved: Saved = (() => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') } catch { return null }
})()
const listeners = new Set<() => void>()
export function savePlan(v: Saved) {
  saved = v
  try {
    if (v) localStorage.setItem(KEY, JSON.stringify(v))
    else localStorage.removeItem(KEY)
  } catch { /* fără stocare */ }
  listeners.forEach(l => l())
}
export const useSavedPlan = () => useSyncExternalStore(l => (listeners.add(l), () => listeners.delete(l)), () => saved)

/* ---------------- Date ---------------- */

export const MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie']
export const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
export function nice(d: string | null) {
  if (!d) return '—'
  const [, m, day] = d.split('-').map(Number)
  return `${day} ${MONTHS[m - 1].slice(0, 3)}`
}
export function nights(from: string | null, to: string | null) {
  if (!from || !to) return 0
  return Math.round((Date.parse(to) - Date.parse(from)) / 86400000)
}
