export const QUEST_XP = {
  promenada: 50, summer: 100, secret: 150, beat: 150, taste: 200, worlds: 350,
  // Archived demo stamps stay valid, but cannot be issued again.
  luno: 50, roata: 40, hype: 60, parola: 50, quiz: 30,
} as const
export type QuestId = keyof typeof QUEST_XP
export const LEVELS = [
  { xp: 0, name: 'Vizitator', voucher: null },
  { xp: 100, name: 'Explorator', voucher: 'Limonadă gratis la Luno' },
  { xp: 300, name: 'Aventurier', voucher: 'Tură gratis cu roata panoramică' },
  { xp: 600, name: 'Comandant', voucher: 'Intrare gratis la Hype Play' },
  { xp: 1000, name: 'Legendă NIBIRU', voucher: 'Shot de espresso la Berărie' },
] as const
export const coinsFor = (xp: number) => xp / 5
export const levelOf = (xp: number) => LEVELS.filter(l => xp >= l.xp).length || 1
// A single QR can complete more than one quest. Skip thresholds already owned.
export function levelsCrossed(fromXp: number, toXp: number) {
  return LEVELS.flatMap(({xp}, index) => index > 0 && fromXp < xp && xp <= toXp ? [index + 1] : [])
}
export const norm = (input: string) => input.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
export function rankOf(xp: number) {
  const level = levelOf(xp), current = LEVELS[level - 1], target = LEVELS[level]?.xp
  return { level, name: current.name, target, percent: target ? ((xp - current.xp) * 100) / (target - current.xp) : 100 }
}
