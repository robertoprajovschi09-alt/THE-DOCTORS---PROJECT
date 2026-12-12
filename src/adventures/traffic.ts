import { STATIONS, type Station } from './quests.ts'
import type { Action, Progress, Series, Zone } from '../passport/types.ts'

type RequestOffer = Extract<Action, { action: 'offer' }>
type Journey = Pick<Progress, 'steps' | 'stamps' | 'zones'>
export type Band = 'low' | 'medium' | 'high' | 'critical' | 'closed'
const criticalAt = 90

// This floor must match the atomic capacity check in worker/zones.ts.
export function baselineFree(zone: Pick<Zone, 'capacity' | 'occupancy'>) {
  return Math.floor(zone.capacity * (100 - zone.occupancy) / 100)
}

// Keep the operator's slider at its exact value. Only active reservations
// increase the load. A remaining fraction of a seat cannot hold a visitor.
export function loadPercent(zone: Zone): number {
  if (zone.open === false) return zone.occupancy
  const slots = baselineFree(zone)
  const reserved = zone.reserved ?? Math.max(0, slots - zone.free)
  if (zone.free <= 0 || reserved >= slots) return 100
  return Math.min(99, zone.occupancy + Math.round(100 * reserved / zone.capacity))
}

export function band(zone: Zone): Band {
  if (zone.open === false) return 'closed'
  const load = loadPercent(zone)
  return load >= criticalAt ? 'critical' : load >= 70 ? 'high' : load >= 50 ? 'medium' : 'low'
}

export function worldFor(point: Station) {
  if (point.quest === 'taste') return 'food'
  if (point.quest === 'beat' || point.id === 'museum') return 'play'
  if (point.id === 'show') return 'show'
  return null
}

export function recommend(p: Journey, request: RequestOffer, today: string, skipped: string[], preferences: Series[] = [], eligible?: ReadonlySet<string>): Station | undefined {
  const size = request.size ?? 1
  if (!Number.isInteger(size) || size < 1 || size > 6) return
  const worlds = p.steps.filter(step => step.id === 'worlds')
  const includeWorld = request.id === 'worlds' || (!request.id && !request.station &&
    ['summer', 'secret', 'beat', 'taste'].every(id => p.stamps.some(s => s.id === id)))
  const dayOpen = !worlds.some(s => s.day === today) && worlds.length < 3
  const available = STATIONS.flatMap(point => {
    if (eligible && !eligible.has(point.id)) return []
    const area = p.zones.find(z => z.id === point.zone)
    if (!area || area.open === false || area.free < size || (request.freeOnly && point.cost !== 'Gratuit')) return []
    if (request.station && point.id !== request.station) return []
    const world = worldFor(point)
    if (includeWorld || point.quest === 'worlds') {
      if (!world || !dayOpen || worlds.some(s => s.step === world)) return []
    } else if (p.steps.some(s => s.id === point.quest && s.step === point.step) ||
      p.stamps.some(s => s.id === point.quest)) return []
    if (request.id && !includeWorld && request.id !== point.quest) return []

    const load = loadPercent(area)
    const family = request.interest === 'family' && ['museum', 'planet', 'sunset', 'basket', 'neon'].includes(point.id)
    // Never override a manual choice. Prefer the visitor's top three within
    // available destinations, with crowding and recent refusals taking precedence.
    const rank = !request.id && request.interest === 'profile' ? preferences.indexOf(point.quest) : -1
    // Keep an uncongested alternative in the primary quest ahead of a
    // slightly shorter walk in a different quest (e.g. museum → SOLIA).
    const affinity = rank === 0 && load < 70 ? 46 : ([35, 18, 8][rank] ?? 0)
    const score = load + point.walk * 2 + (skipped.includes(point.id) ? 150 : 0)
      - affinity
      - (request.interest === point.quest || family ? 28 : 0)
      - (p.steps.some(s => s.id === point.quest) ? 8 : 0)
    return [{ point, score, critical: Number(load >= criticalAt) }]
  })
  // Critical zones remain selectable manually. Automatic choices consider
  // them only when all other eligible stops are unavailable.
  available.sort((a, b) => a.critical - b.critical || a.score - b.score)
  return available[0]?.point
}

// No history, preferences or previous invitations. A preview never holds seats.
export function preview(zones: Zone[], id: Series, size: number): Station | undefined {
  return recommend({ zones, steps: [], stamps: [] }, { action: 'offer', id, size }, '', [])
}
