export const QUEST_XP = {
  promenada: 50, summer: 100, secret: 150, beat: 150, taste: 200, worlds: 350,
  // Archived demo stamps stay valid, but cannot be issued again.
  luno: 50, roata: 40, hype: 60, parola: 50, quiz: 30,
} as const
export type QuestId = keyof typeof QUEST_XP
export const LEVELS = [
  { xp: 0, name: 'Vizitator' }, { xp: 100, name: 'Explorator' },
  { xp: 300, name: 'Aventurier' }, { xp: 600, name: 'Comandant' },
  { xp: 1000, name: 'Legendă NIBIRU' },
] as const
export const coinsFor = (xp: number) => xp / 5
export const levelOf = (xp: number) => LEVELS.filter(l => xp >= l.xp).length || 1
export const norm = (input: string) => input.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
export function rankOf(xp: number) {
  const level = levelOf(xp), current = LEVELS[level - 1], target = LEVELS[level]?.xp
  return { level, name: current.name, target, percent: target ? ((xp - current.xp) * 100) / (target - current.xp) : 100 }
}
