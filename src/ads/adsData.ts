import { useSyncExternalStore } from 'react'

// NIBIRU Ads: restaurantele cumpără afișări care apar în recomandările din Planificator,
// potrivite cu preferințele din pașaport. Restaurantul, cifrele și prețurile sunt demo.

export type Mode = 'economic' | 'balanced' | 'discovery'
export type ModeInfo = { label: string; short: string; text: string; cpm: number; visitRate: number; reach: number; color: string }

/** cpm = lei pe 1.000 de afișări; visitRate = câte afișări devin vizite validate cu QR; reach = cât de larg e publicul. */
export const MODES: Record<Mode, ModeInfo> = {
  economic: {
    label: 'Economic', short: 'Cel mai mic cost', color: 'blue', cpm: 28, visitRate: 0.012, reach: 0.55,
    text: 'Apari doar la oamenii care au bifat exact ce vinzi și doar când zona ta e liniștită. Puține afișări, cele mai ieftine vizite.',
  },
  balanced: {
    label: 'Echilibrat', short: 'Recomandat', color: 'yellow', cpm: 42, visitRate: 0.008, reach: 1,
    text: 'Apari la oamenii cu gusturi potrivite, la orele tale. Raport bun între câți te văd și câți ajung la tine.',
  },
  discovery: {
    label: 'Descoperire', short: 'Acoperire maximă', color: 'pink', cpm: 64, visitRate: 0.005, reach: 1.7,
    text: 'Apari și la oameni care n-au încercat încă ce vinzi, ca să te descopere. Cele mai multe afișări.',
  },
}

/** Zonele liniștite au afișări mai ieftine: așa trimitem oamenii unde e loc. */
export const QUIET_DISCOUNT = 0.4

export const RESTAURANT = {
  name: 'Luno Pizza & Pasta',
  initials: 'L',
  zone: 'Promenada Sud',
  quiet: true,
  category: 'Pizza & paste',
  img: '/media/shop-luno.webp',
}

export const AUDIENCE_FOOD = [
  { id: 'pizza', label: 'Pizza & paste', share: 0.24 },
  { id: 'burger', label: 'Burgeri', share: 0.31 },
  { id: 'street', label: 'Street food', share: 0.27 },
  { id: 'seafood', label: 'Fructe de mare', share: 0.12 },
  { id: 'veggie', label: 'Vegetarian', share: 0.09 },
  { id: 'sweet', label: 'Deserturi', share: 0.22 },
]
export const SLOTS = [
  { id: 'lunch', label: 'Prânz', hours: '12–16' },
  { id: 'evening', label: 'Seara', hours: '18–22' },
  { id: 'night', label: 'Noaptea', hours: '22–02' },
]
export const COMPANY = [
  { id: 'friends', label: 'Cu prietenii' },
  { id: 'family', label: 'Cu familia' },
  { id: 'couple', label: 'În cuplu' },
  { id: 'solo', label: 'Singur' },
]
const DAILY_VISITORS = 56000 // media zilnică din sezonul 2026 (2,6 mil. vizite / 46 de zile)

/** Câți oameni pe zi ar putea vedea campania, după gusturi, ore și mod. */
export function audienceSize(foods: string[], slots: string[], mode: Mode) {
  const food = Math.min(1, AUDIENCE_FOOD.filter(f => foods.includes(f.id)).reduce((s, f) => s + f.share, 0)) || 0.05
  const time = Math.max(1, slots.length) / SLOTS.length
  return Math.round((DAILY_VISITORS * food * time * MODES[mode].reach) / 50) * 50
}

/** Estimarea din bugetul zilnic și numărul de zile. */
export function estimate(mode: Mode, daily: number, days: number, quiet = RESTAURANT.quiet) {
  const cpm = MODES[mode].cpm * (quiet ? 1 - QUIET_DISCOUNT : 1)
  const spend = daily * days
  const impressions = Math.round((spend / cpm) * 1000)
  const visits = Math.round(impressions * MODES[mode].visitRate)
  return { cpm: +cpm.toFixed(2), spend, impressions, visits, costPerVisit: visits ? +(spend / visits).toFixed(2) : 0 }
}

/* ---------------- Campanii ---------------- */

export type Stats = { impressions: number; plans: number; visits: number; spent: number }
export type Campaign = {
  id: string
  name: string
  mode: Mode
  foods: string[]
  slots: string[]
  company: string[]
  daily: number
  days: number
  offer: { title: string; text: string }
  status: 'active' | 'paused'
  created: string
  stats: Stats
}

const DEMO: Campaign[] = [
  {
    id: 'c1', name: 'Pizza Duo de seară', mode: 'balanced', foods: ['pizza'], slots: ['evening'], company: ['friends', 'couple'],
    daily: 80, days: 14, status: 'active', created: '2026-12-05',
    offer: { title: 'A doua pizza -50%', text: 'Diavola + Margherita la 58 lei, pe terasa din Promenada Sud.' },
    stats: { impressions: 22200, plans: 1480, visits: 196, spent: 560 },
  },
  {
    id: 'c2', name: 'Prânz liniștit', mode: 'economic', foods: ['pizza', 'veggie'], slots: ['lunch'], company: ['family', 'solo'],
    daily: 35, days: 14, status: 'active', created: '2026-12-07',
    offer: { title: 'Meniul zilei 39 lei', text: 'Paste + limonadă, servite în 10 minute, fără coadă.' },
    stats: { impressions: 10400, plans: 830, visits: 131, spent: 175 },
  },
  {
    id: 'c3', name: 'Descoperă Luno', mode: 'discovery', foods: ['pizza', 'burger', 'street'], slots: ['evening', 'night'], company: [],
    daily: 120, days: 7, status: 'paused', created: '2026-11-29',
    offer: { title: 'Prima felie din partea casei', text: 'Pentru cine vine prima dată la Luno.' },
    stats: { impressions: 21900, plans: 610, visits: 104, spent: 840 },
  },
]

const KEY = 'nibiru.ads'
let campaigns: Campaign[] = (() => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? DEMO } catch { return DEMO }
})()
const listeners = new Set<() => void>()
function commit(next: Campaign[]) {
  campaigns = next
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* fără stocare */ }
  listeners.forEach(l => l())
}
export const useCampaigns = () => useSyncExternalStore(l => (listeners.add(l), () => listeners.delete(l)), () => campaigns)
export const addCampaign = (c: Campaign) => commit([c, ...campaigns])
export const toggleCampaign = (id: string) => commit(campaigns.map(c => (c.id === id ? { ...c, status: c.status === 'active' ? 'paused' : 'active' } : c)))
export const resetCampaigns = () => commit(DEMO)

/* ---------------- Activitate live (pentru demo) ---------------- */
export type AdEvent = { t: number; what: 'impressions' | 'plans'; campaign: string; matched: string[] }
const EKEY = 'nibiru.adsEvents'
let events: AdEvent[] = (() => {
  try { return JSON.parse(localStorage.getItem(EKEY) ?? '[]') } catch { return [] }
})()
const eventListeners = new Set<() => void>()
export const useAdEvents = () => useSyncExternalStore(l => (eventListeners.add(l), () => eventListeners.delete(l)), () => events)
export function clearAdEvents() {
  events = []
  try { localStorage.removeItem(EKEY) } catch { /* fără stocare */ }
  eventListeners.forEach(l => l())
}

/** Planificatorul raportează afișarea și adăugarea în plan (cifrele din portal cresc pe loc). */
export function track(id: string, what: 'impressions' | 'plans', matched: string[] = []) {
  events = [{ t: Date.now(), what, campaign: id, matched }, ...events].slice(0, 20)
  try { localStorage.setItem(EKEY, JSON.stringify(events)) } catch { /* fără stocare */ }
  eventListeners.forEach(l => l())
  commit(campaigns.map(c => {
    if (c.id !== id) return c
    const cost = what === 'impressions' ? estimate(c.mode, 1, 1).cpm / 1000 : 0
    return { ...c, stats: { ...c.stats, [what]: c.stats[what] + 1, spent: +(c.stats.spent + cost).toFixed(2) } }
  }))
}

/**
 * Ce campanie recomandăm în planul unui vizitator.
 * Economic și Echilibrat: doar dacă mâncarea bifată în pașaport se potrivește.
 * Descoperire: apare și fără potrivire, ca omul să descopere locul.
 */
export function pickSponsored(list: Campaign[], foods: string[]) {
  const active = list.filter(c => c.status === 'active')
  const match = active.find(c => c.mode !== 'discovery' && c.foods.some(f => foods.includes(f)))
    ?? active.find(c => c.mode === 'discovery' && c.foods.some(f => foods.includes(f)))
  if (match) return { campaign: match, matched: AUDIENCE_FOOD.filter(f => match.foods.includes(f.id) && foods.includes(f.id)).map(f => f.label) }
  const discovery = active.find(c => c.mode === 'discovery')
  return discovery ? { campaign: discovery, matched: [] as string[] } : null
}

export const totals = (list: Campaign[]) =>
  list.reduce((t, c) => ({ impressions: t.impressions + c.stats.impressions, plans: t.plans + c.stats.plans, visits: t.visits + c.stats.visits, spent: t.spent + c.stats.spent }), { impressions: 0, plans: 0, visits: 0, spent: 0 })

/** Ultimele 7 zile, pentru grafic (demo, aceleași cifre la fiecare deschidere). */
export const WEEK = [
  { day: 'L', impressions: 4210, visits: 44 },
  { day: 'Ma', impressions: 3880, visits: 40 },
  { day: 'Mi', impressions: 4630, visits: 52 },
  { day: 'J', impressions: 5120, visits: 57 },
  { day: 'V', impressions: 7340, visits: 82 },
  { day: 'S', impressions: 8150, visits: 93 },
  { day: 'D', impressions: 6930, visits: 63 },
]
export const HOURS = [8, 14, 22, 18, 12, 9, 16, 34, 58, 81, 100, 92, 74, 51, 30]
export const HOUR_LABELS = ['12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '00', '01', '02']

export const fmt = (n: number) => (n >= 10000 ? `${(n / 1000).toFixed(1).replace('.', ',')}k` : n.toLocaleString('ro-RO'))
export const lei = (n: number) => `${n.toLocaleString('ro-RO', { maximumFractionDigits: 2 })} lei`
