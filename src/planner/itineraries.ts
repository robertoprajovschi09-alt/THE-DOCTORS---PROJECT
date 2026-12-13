import { byStation, STATIONS, ZONES, type Station } from '../adventures/quests.ts'
import { band, baselineFree } from '../adventures/traffic.ts'
import type { DemoPerson } from '../demo/people.ts'
import { beerEvents } from '../home/homeData.ts'
import { walkingPath } from '../map/walk.ts'
import type { Zone } from '../passport/types.ts'
import { ADMISSION, hhmm, iso, MONTHS, type Answers, type Plan, type Stop } from './plan.ts'

export const VARIANTS = ['Economic', 'Echilibrat', 'Descoperire'] as const
export type Variant = typeof VARIANTS[number]
export type Visit = Stop & {
  station: string; pin: string; duration: number
  sponsorship?: { venue:'bunzo'|'crispo'|'luno'; campaignId?: string; title?: string }
}
export type Itinerary = Omit<Plan, 'stops'> & { variant: Variant; stops: Visit[]; avoided: string[] }

const seed = ZONES.map(z => ({ ...z, open: true, free: baselineFree(z) }))

// Fiecare grup de opțiuni reprezintă o singură oprire, în ordinea preferinței.
// Meniurile, provocările și punctele foto se rezolvă prin catalogul comun cu harta.
const lunch = ['burger', 'pizza', 'chicken']
const snack = ['cake', 'gelato', 'waffle']
const drink = ['smoothie', 'fresh', 'lemonade']
const museum = ['museum', 'planet', 'neon']
const wheel = ['wheel', 'sunset', 'brand']
const photo = ['planet', 'neon', 'sunset']
const coast = ['sunset', 'neon', 'planet']
const sport = ['basket', 'roller', 'padel']
const routes: Record<DemoPerson['kind'], Record<Variant, string[][]>> = {
  familie: {
    Economic: [lunch, wheel, museum, ['brand', ...photo]],
    Echilibrat: [lunch, wheel, museum, photo, snack],
    Descoperire: [lunch, wheel, museum, photo, drink, snack],
  },
  singur: {
    Economic: [lunch, ['basket', ...photo], coast],
    Echilibrat: [lunch, sport, ['zip', 'roller', 'padel'], ['gaming', ...coast]],
    Descoperire: [lunch, sport, ['zip', 'roller', 'padel'], ['gaming', ...photo], coast, drink],
  },
  cuplu: {
    Economic: [drink, photo, coast],
    Echilibrat: [drink, wheel, coast, ['gelato', 'cake']],
    Descoperire: [drink, museum, wheel, photo, ['gelato', 'cake']],
  },
}

const foodChoices: Record<string, string> = { Burgeri: 'burger', Pizza: 'pizza', 'Crispy chicken': 'chicken' }
const gameChoices: Record<string, string> = {
  Baschet: 'basket', Padel: 'padel', 'Patinaj pe role': 'roller', Tiroliană: 'zip', Gaming: 'gaming', 'Jocuri VR': 'gaming',
}

// Only compare walks drawn on the demo map. Keep the start and end as chosen.
const lengths = new Map<string, number>()
function walk(from: Pick<Visit, 'pin'>, to: Pick<Visit, 'pin'>) {
  const key = from.pin + '/' + to.pin
  if (!lengths.has(key)) {
    const path = walkingPath(from.pin, to.pin)
    lengths.set(key, path.reduce((sum, [x, y], i) => i
      ? sum + Math.hypot(x - path[i - 1][0], y - path[i - 1][1]) : sum, 0))
  }
  return lengths.get(key)!
}

export function reduceDetours<T extends {pin: string}>(stops: T[], fixed = 1) {
  for (let i = fixed; i < stops.length - 2; i++) {
    const [a, b, c, d] = stops.slice(i - 1, i + 3)
    if (walk(a, c) + walk(b, d) < walk(a, b) + walk(c, d)) stops.splice(i, 2, c, b)
  }
}

function shortenWalk(stops: Visit[], start: number, pause: number) {
  reduceDetours(stops)
  let time = start
  for (const stop of stops) {
    stop.time = hhmm(time)
    time += stop.duration + pause
  }
}

export function groupSize(person: DemoPerson, a: Answers) {
  if (a.company[0] === 'a') return 1
  return a.size ?? (a.company[0] === person.planner.company[0] ? person.size : 2)
}

export function windowFor(a: Answers) {
  switch (a.time[0]) {
    case 'a': return { start: 14 * 60, end: 18 * 60 }
    case 'b': return { start: 18 * 60, end: 22 * 60 }
    case 'c': return { start: 22 * 60, end: 24 * 60 }
    default: {
      const match = /^(\d{1,2})(?::([0-5]\d))?\s*[-–—]\s*(\d{1,2})(?::([0-5]\d))?$/.exec(a.other.time?.trim() ?? '')
      if (!match || +match[1] > 23 || +match[3] > 24 || (+match[3] === 24 && Number(match[4]))) return null
      const start = +match[1] * 60 + Number(match[2] ?? 0)
      const end = +match[3] * 60 + Number(match[4] ?? 0)
      return start === end ? null : { start, end: end < start ? end + 1440 : end }
    }
  }
}

export function budgetFor(a: Answers) {
  if (a.budget[0] === 'd') {
    const m = /^(\d{1,7})(?:[,.](\d{1,2}))?\s*(lei|ron)?$/i.exec(a.other.budget?.trim() ?? '')
    return m ? Number(m[1] + '.' + (m[2] ?? '0')) : null
  }
  return a.budget[0] === 'a' ? 199 : a.budget[0] === 'b' ? 500 : null
}

function activity(point: Station, economic: boolean) {
  if (point.id === 'museum' && !economic) return { cost: ADMISSION.museum, duration: 45, what: 'Vizită la muzeu' }
  if (point.id === 'wheel' && !economic) return { cost: ADMISSION.wheel, duration: 25, what: 'O tură deasupra festivalului' }
  const cost = point.cost === 'Gratuit' ? 0 : parseInt(point.cost, 10)
  if (point.quest === 'taste') return { cost, duration: point.step === 'street' ? 35 : 20, what: point.name.split(' · ')[1] }
  if (point.quest === 'summer') return { cost, duration: 15, what: 'Fotografie la ' + point.name }
  if (point.quest === 'secret') return { cost, duration: 10, what: 'Caută indiciul de la exterior, fără bilet.' }
  return { cost, duration: 30, what: point.clue }
}

export function buildAlternatives(a: Answers, person: DemoPerson, zones: Zone[] = seed): Itinerary[] {
  const size = groupSize(person, a)
  const limit = budgetFor(a)
  const window = windowFor(a)
  const flexible = a.avoid.includes('c') || a.wish.includes('c')
  const family = a.group ? a.group === 'familie' : person.kind === 'familie' || (a.company[0] === 'b' && person.kind !== 'cuplu')
  const relaxed = a.group ? a.group === 'cuplu' || a.wish[0] === 'c' || person.quests[0] === 'summer' : person.kind === 'cuplu'
  const profile = family ? 'familie' : relaxed && a.wish[0] !== 'b' ? 'cuplu' : 'singur'
  const pause = flexible ? 25 : 15
  const preferences = new Set([
    ...person.answers.mancare.map(v => foodChoices[v]),
    ...person.answers.atractii.map(v => gameChoices[v]),
  ])
  const firstMeal = a.group && STATIONS.find(st => st.quest === 'taste' && st.zone === person.restaurant.toLowerCase())
  const byZone = new Map(zones.map(z => [z.id, z]))
  return VARIANTS.map(variant => {
    const stops: Visit[] = []
    const avoided = new Set<string>()
    const chosen = routes[profile][variant]
    const slots = flexible && profile !== 'cuplu' ? chosen.slice(0, -1) : chosen
    let time = window?.start ?? 0
    let total = 0
    for (const [index, choices] of slots.entries()) {
      const candidates = [...choices].sort((a, b) => Number(preferences.has(b)) - Number(preferences.has(a)))
      if (index === 0 && firstMeal) candidates.unshift(firstMeal.id)
      for (const id of candidates) {
        const point = byStation(id)
        if (!point || !window || stops.some(stop => stop.pin === point.zone)) continue
        let visit = activity(point, variant === 'Economic')
        if (limit !== null && total + visit.cost * size > limit) visit = activity(point, true)
        const cost = visit.cost * size
        if (!Number.isFinite(cost) || (limit !== null && total + cost > limit) || time + visit.duration > window.end) continue
        const zone = byZone.get(point.zone)
        if (!zone?.open || zone.free < size || (a.avoid.includes('a') && band(zone) === 'critical')) {
          avoided.add(zone?.name ?? ZONES.find(z => z.id === point.zone)?.name ?? point.name)
          continue
        }
        stops.push({ ...visit, station: id, pin: zone.id, place: zone.name, time: hhmm(time), cost })
        total += cost
        // Pauze de mers incluse în succesiunea orelor, mai lungi pentru un ritm relaxat.
        time += visit.duration + pause
        break
      }
    }
    const tips = []
    if (a.avoid.includes('b') && window && stops.length >= 4) shortenWalk(stops, window.start, pause)
    if (family) tips.push('La atracții, verifică împreună cu personalul regulile de acces pentru copii.')
    if (flexible && stops.length > 1) tips.push('Ai câte 25 de minute între opriri pentru plimbare și pauze.')
    return { variant, total, limit, stops, avoided: [...avoided], tips }
  })
}

export function eventsDuring(a: Pick<Answers, 'from' | 'to'>, events = beerEvents) {
  return events.filter(event => {
    if (!a.from || !a.to) return false
    const prefix = event.date.match(/[a-z]{3}/i)?.[0].toLowerCase()
    const month = MONTHS.findIndex(m => m.slice(0, 3) === prefix)
    const day = iso(2027, month, parseInt(event.date, 10))
    return month >= 0 && day >= a.from && day <= a.to
  })
}

export function matchingArtists(a: Answers, person: DemoPerson, events = beerEvents) {
  return eventsDuring(a, events).filter(event => person.answers.artisti.includes(event.artist))
}
