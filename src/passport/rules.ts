// The same reward table feeds the Worker and the mobile demo.
export const QUEST_XP = {
  promenada: 50, luno: 50, roata: 40, hype: 60, parola: 50, quiz: 30,
} as const
export type QuestId = keyof typeof QUEST_XP
export const XP_PER_LEVEL = 100
export const coinsFor = (xp: number) => xp / 5
export const levelOf = (xp: number) => Math.floor(xp / XP_PER_LEVEL) + 1
export const norm = (input: string) => input.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
