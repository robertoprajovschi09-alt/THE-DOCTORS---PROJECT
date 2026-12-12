import type { QuestId } from './rules.ts'
export type Series = 'summer' | 'secret' | 'beat' | 'taste' | 'worlds'
export type Stamp = { id: QuestId; earnedAt: string }
export type Step = { id: Series; step: string; station: string; earnedAt: string; day: string }
export type Zone = { open: boolean; id: string; name: string; occupancy: number; reserved?: number; free: number; capacity: number }
export type Offer = { key: string; id: Series; station: string; expires: number; accepted: boolean; size: number }
export type Purchase = { cost: number; id: string; code: string; earnedAt: string; usedAt: string | null }
export type Progress = {
  xp: number; coins: number; level: number; stamps: Stamp[]
  completed: boolean; earnedAt: string | null
  steps: Step[]; zones: Zone[]; offer: Offer | null; room: string | null
  purchases: Purchase[]; simulated: boolean
}
export type Result = Progress & { awarded: QuestId[]; message?: string }
export type Action =
  | { action: 'offer'; id?: Series; station?: string; size?: number; interest?: string; priorities?: Series[]; freeOnly?: boolean }
  | { action: 'accept' | 'release' | 'simulate' | 'leave'; offerId?: string }
  | { action: 'scan'; code: string }
  | { action: 'join'; room: string }
  | { action: 'buy' | 'redeem'; id: string }
export type Occupancy = Zone & { reserved: number; offered: number; accepted: number; completed: number }
export type Dashboard = { room: string; zones: Occupancy[] }
