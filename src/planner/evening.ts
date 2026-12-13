import { STATIONS, ZONES, byStation } from '../adventures/quests.ts'
import { band, baselineFree } from '../adventures/traffic.ts'
import type { Zone } from '../passport/types.ts'
import type { Group } from '../visit/groups.ts'
import { ADMISSION, hhmm } from './plan.ts'
import { reduceDetours, VARIANTS, type Itinerary, type Variant, type Visit } from './itineraries.ts'

export type Interest = 'sport' | 'relaxare' | 'gastronomie' | 'explorare'
export type PlanInput = {
  group: Group; size: number; from: string; to: string; start: string; end: string
  interests: Interest[]; avoidCrowds: boolean; meal: boolean; favorites: string[]
}
export type Suggestions = Record<Variant, string[]>
export const example: PlanInput = {
  group:'prieteni', size:3, from:'2027-07-19', to:'2027-07-19', start:'17:00', end:'22:00',
  interests:['sport','gastronomie'], avoidCrowds:true, meal:true, favorites:[],
}
export const demoZones: Zone[] = ZONES.map(z => ({...z, open:true, free:baselineFree(z)}))
export const minutes = (clock: string) => {
  const [h,m] = clock.split(':').map(Number)
  return (h < 4 ? h + 24 : h) * 60 + m
}
const dayOK = (v: string) => typeof v === 'string' && /^2027-0[6-9]-\d\d$/.test(v) &&
  Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10) === v
const timeOK = (v: string) => typeof v === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v)
export function validInput(value: unknown): value is PlanInput {
  if (!value || typeof value !== 'object') return false
  const p = value as PlanInput
  return ['singur','cuplu','prieteni','familie'].includes(p.group) && Number.isInteger(p.size) &&
    (p.group === 'singur' ? p.size === 1 : p.group === 'cuplu' ? p.size === 2 : p.size >= 2 && p.size <= 6) &&
    dayOK(p.from) && dayOK(p.to) && p.from <= p.to &&
    timeOK(p.start) && timeOK(p.end) && minutes(p.start) >= 17*60 && minutes(p.end) <= 27*60 &&
    minutes(p.start)+30 <= minutes(p.end) && typeof p.avoidCrowds === 'boolean' && typeof p.meal === 'boolean' &&
    Array.isArray(p.interests) && p.interests.length > 0 && p.interests.length <= 4 &&
    p.interests.every(i => ['sport','relaxare','gastronomie','explorare'].includes(i)) &&
    Array.isArray(p.favorites) && p.favorites.length <= 12 && p.favorites.every(id => byStation(id))
}

// The public Promenada directory confirms the activities. Menus, durations, prices
// and capacities are the team's demo data, never values written by a language model.
const activities: Record<string, [string,number]> = {
  basket: ['Baschet în aer liber', 45], padel: ['Meci de padel', 45],
  gaming: ['Gaming și simulatoare VR', 40], roller: ['Patinaj pe role', 45],
  zip: ['Tiroliană', 25], museum: ['Vizită la Muzeul Planetelor', 45],
  wheel: ['Tură cu roata panoramică', 25], planet: ['Plimbare printre planete', 30],
  sunset: ['Pauză foto la malul mării', 25], neon: ['Plimbare printre lumini', 25],
}
export type Item = {id:string; place:string; pin:string; what:string; kind:string; price:number; duration:number}
export const menu: Item[] = STATIONS.flatMap(s => {
  const food = s.quest === 'taste'
  if (!food && !activities[s.id]) return []
  const [what,duration] = food
    ? [s.name.split(' · ')[1], s.step === 'street' ? 35 : 20] as const
    : activities[s.id]
  const price = s.id === 'museum' || s.id === 'wheel' ? ADMISSION[s.id] :
    s.cost === 'Gratuit' ? 0 : parseInt(s.cost,10)
  const place = s.id === 'basket' ? 'Baschet' : ['planet','sunset','neon'].includes(s.id) ? s.name :
    ZONES.find(z => z.id === s.zone)!.name
  return [{id:s.id, place, what, duration, pin:s.zone, price, kind:food ? s.step : 'activity'}]
})
export const itemById = (id: string) => menu.find(i => i.id === id)
export function available(input: PlanInput, zones: Zone[] = demoZones) {
  return menu.filter(item => {
    const z = zones.find(zone => zone.id === item.pin)
    if (!z?.open || z.free < input.size || (input.avoidCrowds && band(z) === 'critical')) return false
    if (item.kind === 'street' && !input.meal) return false
    if (input.group === 'familie' && ['zip','roller','padel'].includes(item.id)) return false
    if (input.group === 'singur' && item.id === 'padel') return false
    return item.duration <= minutes(input.end) - minutes(input.start)
  })
}

export function parseSuggestions(value: unknown, pool: Item[]): Suggestions | null {
  if (!value || typeof value !== 'object') return null
  const result = {} as Suggestions
  for (const variant of VARIANTS) {
    const ids = (value as Record<string,unknown>)[variant]
    if (!Array.isArray(ids) || !ids.length || ids.length > 14 || !ids.every(id => pool.some(i => i.id === id))) return null
    result[variant] = [...new Set<string>(ids)]
  }
  return result
}
const localOrder: Suggestions = {
  Economic: ['planet','pizza','basket','sunset','neon','gelato','chicken','burger'],
  Echilibrat: ['basket','pizza','museum','gelato','wheel','gaming','neon','chicken','burger','roller','sunset','smoothie','planet'],
  Descoperire: ['roller','chicken','zip','wheel','smoothie','gaming','museum','padel','burger','pizza','neon','planet'],
}
const highlights: Record<Interest,string[]> = {
  sport:['basket','padel','roller'], relaxare:['sunset','wheel','planet'],
  gastronomie:['pizza','smoothie','gelato'], explorare:['museum','wheel','zip'],
}
const pause = 15
export const finish = (stop:Visit) => hhmm(minutes(stop.time) + stop.duration)
export function toStop(item:Item, time:string, size:number):Visit {
  return {station:item.id, pin:item.pin, time, place:item.place, what:item.what,
    duration:item.duration, cost:item.price*size}
}
export function generatePlans(input:PlanInput, pool:Item[], ai?:Suggestions): Itinerary[] {
  const start = minutes(input.start), end = minutes(input.end), span = end-start
  const preferred = [...input.favorites, ...input.interests.flatMap(i=>highlights[i])]
  const allMeals = pool.filter(i=>i.kind==='street').sort((a,b)=>a.price-b.price)
  const prior = new Set<string>()
  return VARIANTS.map((variant,vi) => {
    const economic = vi === 0
    const base = localOrder[variant]
    const picks = ai?.[variant] ?? []
    const priority = preferred.filter(id => itemById(id)?.kind === 'activity')
    const likedFood = input.favorites.filter(id=>allMeals.some(i=>i.id===id))
    const ranked = [...new Set([...picks, ...priority.slice(0,1), ...base, ...preferred, ...pool.map(i=>i.id)])]
    const options = ranked.flatMap(id=>pool.filter(i=>i.id===id))
    const main = (economic ? allMeals : [...likedFood,...ranked].flatMap(id=>allMeals.filter(i=>i.id===id)))
    const meals = span < 95 && !ai && allMeals.length ? [allMeals[vi % allMeals.length],...main] : main
    const freeOnly = economic && pool.some(i=>i.kind==='activity' && !i.price)
    const stops:Visit[] = []
    const result:Itinerary = { variant, total:0, limit:null, stops, avoided:[], tips:[] }
    const meal = input.meal ? meals[0] : undefined
    if (input.meal && !meal) {
      result.tips.push('Nu încape o masă pentru tot grupul. Schimbă intervalul sau preferințele.')
      return result
    }
    const chosen:Item[] = []
    let used = 0
    function add(item:Item) {
      if (chosen.some(c=>c.pin===item.pin || (c.kind!=='activity' && c.kind===item.kind))) return
      const length = item.duration + (chosen.length ? pause : 0)
      if (length + used > span) return
      chosen.push(item)
      used += length
    }
    if (meal) add(meal)
    const nonMeals = options.filter(i=>i.kind!=='street' && (!freeOnly || !i.price))
    const limit = economic ? 5 : vi===1 ? 6 : 8
    for (const i of nonMeals) {
      if (chosen.length>=limit) break
      if (vi===1 && i.kind==='activity' && i.price && chosen.some(c=>c.kind==='activity'&&c.price)) continue
      add(i)
    }
    // A meal normally follows the first activity. In short windows keep the requested meal.
    if (meal && chosen.length>1 && span>=95) {
      const first=chosen.findIndex(i=>i.kind==='activity')
      if (first>0) chosen.unshift(...chosen.splice(first,1))
    }
    // Keep the first activity and meal, shorten later walks on NIBIRU's demo map.
    reduceDetours(chosen, meal ? 2 : 1)
    const fingerprint = () => chosen.map(i=>i.id).join(',')
    if (prior.has(fingerprint())) {
      for (let j=chosen.length-1;j>=0&&prior.has(fingerprint());j--) {
        const old=chosen[j]
        const other = (old.kind==='street'?allMeals:nonMeals).find(item =>
          item.kind===old.kind && !chosen.some(c=>c.pin===item.pin) && used-old.duration+item.duration<=span &&
          !prior.has(chosen.map((c,k)=>k===j?item.id:c.id).join(',')))
        if(other) { chosen[j]=other; used+=other.duration-old.duration }
      }
    }
    if (!chosen.length || prior.has(fingerprint())) {
      result.tips.push('Nu există o variantă distinctă pentru acest interval.')
      return result
    }
    prior.add(fingerprint())
    let clock=start
    // Spare time becomes identifiable breaks, not fictional activity durations.
    const extra=Math.min(30,Math.floor((span-used)/Math.max(1,chosen.length-2)/5)*5)
    for (const [j,item] of chosen.entries()) {
      if (j>0) clock+=pause+(j>1?extra:0)
      const stop=toStop(item,hhmm(clock),input.size)
      stops.push(stop)
      result.total+=stop.cost
      clock+=stop.duration
    }
    return result
  })
}

// Repair just the affected stop. Preserve times, earlier stops and the accepted
// itinerary until the visitor approves a fresh proposal.
export function replacement(plan:Itinerary, from:number, input:PlanInput, zones:Zone[]) {
  const pool=available(input,zones)
  const index=plan.stops.findIndex((s,i)=>i>=from&&!pool.some(item=>item.id===s.station))
  if (index<0) return null
  const old=plan.stops[index], next=plan.stops[index+1]
  const kind=itemById(old.station)?.kind
  const room=zones.find(z=>z.id===old.pin)
  const reason=!room?.open ? old.place+' este închis acum.' :
    room.free<input.size ? old.place+' · '+room.free+' '+(room.free===1?'loc liber':'locuri libere') : old.place+' este aglomerat.'
  const candidate=pool.filter(i=>i.kind===kind&&!plan.stops.some(s=>s.pin===i.pin)
    && minutes(old.time)+i.duration<=(next?minutes(next.time)-pause:minutes(input.end)))
    .sort((a,b)=>a.price-b.price)[0]
  if (!candidate) return { index,reason,proposal:null }
  const stop=toStop(candidate,old.time,input.size)
  const proposal = {...plan, total:plan.total-old.cost+stop.cost, stops:plan.stops.with(index,stop)}
  return {index,reason,proposal}
}
