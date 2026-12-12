import { SPOTS } from '../map/walk.ts'
import { ZONES } from './quests.ts'
import type { Series } from '../passport/types.ts'

export type Fix = { lat: number; lon: number; accuracy: number; at: number }
export type Signal = { fix: Fix; consent: true; visible: true; available: boolean; minutes: number
  size: number; priorities: Series[]; budget: number; meal: boolean; family: boolean; next?: string }
export const screens = ['south','solia','neon']
export const screenLabel = (id: string) => ZONES.find(z => z.id === id)?.name ?? 'Promenada'
export const activationPattern = /^START-[A-Z2-9]{16}$/
export const lifetime = 60_000
// Pilot only. The official directions (nibiru.net/cum-ajungi, Waze sxu65fgpy)
// give one reference point, not surveyed boundaries. Replace these offsets
// with the organiser's screen locations and venue polygons before field use.
export function coordinates(id: string) {
  const [x,y] = SPOTS[id], [x0,y0] = SPOTS.south
  return { lat: 43.96177 + (y0-y)*0.63/111195, lon: 28.645756 + (x-x0)*0.63/80040 }
}
export function metres(a: Pick<Fix,'lat'|'lon'>, b: Pick<Fix,'lat'|'lon'>) {
  return Math.hypot((a.lat-b.lat)*111195,(a.lon-b.lon)*80040)
}
const places = [...ZONES.map(z=>z.id),'arena','beraria','fool','promenada','gateWest','gateEast']
export const protectedAreas = ['stage','arena','beraria','fool','gateWest','gateEast']
export function nearest(fix: Fix, ids = screens) {
  return ids.map(id=>({id, distance:metres(fix,coordinates(id))})).sort((a,b)=>a.distance-b.distance)[0]
}
export function locate(fix: Fix | undefined, now: number) {
  if (!fix || ![fix.lat,fix.lon,fix.accuracy,fix.at].every(Number.isFinite)
    || fix.accuracy<=0 || fix.accuracy>35 || now-fix.at>=lifetime || fix.at>now+5000) return null
  const p = nearest(fix,places)
  if (p.distance + fix.accuracy > 72) return null
  const busy = nearest(fix,protectedAreas)
  if (busy.distance <= 32 + fix.accuracy) return busy.id
  return p.id
}
export function atScreen(fix: Fix, id: string, now:number) {
  return locate(fix,now)===id && metres(fix,coordinates(id)) + fix.accuracy <= 45
}
