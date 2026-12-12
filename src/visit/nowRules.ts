import { byId, byStation, QUESTS } from '../adventures/quests.ts'
import { band, recommend } from '../adventures/traffic.ts'
import type { DemoPerson } from '../demo/people.ts'
import type { Progress, Zone } from '../passport/types.ts'
import { ITEMS } from '../shop/catalog.ts'

type Visitor = Pick<DemoPerson, 'size' | 'quests' | 'restaurant'>
const localDay = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Bucharest', year: 'numeric', month: '2-digit', day: '2-digit',
})

const eligible = (zone: Zone, size: number) => zone.open && zone.free >= size && band(zone) !== 'critical'

// A read-only suggestion. The worker checks capacity again when the visitor asks for the quest.
export function nextMission(person: Visitor, p: Progress, now: number) {
  const day = localDay.format(now)
  const offer = p.offer && p.offer.expires > now ? p.offer : null
  const completed = new Set(p.stamps.map(s => s.id))
  const worldsOnly = QUESTS.every(q => q.id === 'worlds' || completed.has(q.id))
  if (!offer && worldsOnly) {
    if (completed.has('worlds')) return { state: 'complete' } as const
    if (p.steps.some(s => s.id === 'worlds' && s.day === day)) return { state: 'tomorrow' } as const
  }
  // An existing invitation already uses its group's seats. Never subtract them twice.
  const point = offer ? byStation(offer.station) : recommend(
    { ...p, zones: p.zones.filter(z => eligible(z, person.size)) },
    { action: 'offer', size: person.size, interest: 'profile' }, day, [], person.quests,
  )
  const zone = point && p.zones.find(z => z.id === point.zone)
  const quest = point && byId(offer?.id ?? (worldsOnly ? 'worlds' : point.quest))
  if (!point || !zone?.open || !quest || completed.has(quest.id)) return { state: 'unavailable' } as const
  const count = p.steps.filter(step => step.id === quest.id).length
  const to = offer ? '/adventures' : '/adventures?quest=' + quest.id + (point.quest === quest.id ? '&spot=' + point.id : '')
  return { state: 'quest', quest, point, zone, count, offer, to } as const
}

export function restaurantOffer(person: Visitor, p: Progress, pick = nextMission(person, p, Date.now())) {
  const preferred = person.restaurant.toLowerCase()
  const restaurant = p.zones.some(z => z.id === preferred && eligible(z, person.size)) ? preferred
    : pick.state === 'quest' && pick.point.quest === 'taste' && eligible(pick.zone, person.size) ? pick.zone.id : null
  return ITEMS.find(item => item.photo && item.brand.toLowerCase() === restaurant &&
    !p.purchases.some(purchase => purchase.id === item.id))
}
