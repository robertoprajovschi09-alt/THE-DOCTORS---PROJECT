import type { QuestId } from './rules.ts'
export type Series = 'summer' | 'secret' | 'beat' | 'taste' | 'worlds'
export type Stamp = { id: QuestId; earnedAt: string }
export type Step = { id: Series; step: string; station: string; earnedAt: string; day: string }
export type Zone = { open: boolean; id: string; name: string; occupancy: number; reserved?: number; free: number; capacity: number }
export type Selection = 'n8n-ai'|'n8n-local'|'local'
export type Offer = { selection?:Selection; originLoad?:number; destinationLoad?:number; matched?:boolean; key: string; id: Series; station: string; expires: number; accepted: boolean; size: number; proofs: number }
export type Purchase = { cost: number; id: string; code: string; earnedAt: string; usedAt: string | null }
export type Progress = {
  message?: string
  gate?: { active: boolean; total: number; day: string; zone?: string; nextRequest?:number; crowdAt?:number; scenario?:boolean }
  xp: number; coins: number; level: number; stamps: Stamp[]
  completed: boolean; earnedAt: string | null
  steps: Step[]; zones: Zone[]; offer: Offer | null; room: string | null
  purchases: Purchase[]; simulated: boolean
}
export type Result = Progress & { awarded: QuestId[] }
export type Action = (
  | { action:'demoMove'; zone:string; skipRest?:boolean }
  | { action:'activate'; code:string }
  | { action:'pulse' | 'stop' | 'request' }
  | { action: 'offer'; id?: Series; station?: string; size?: number; interest?: string; priorities?: Series[]; freeOnly?: boolean }
  | { action: 'accept' | 'release' | 'simulate' | 'leave'; offerId?: string }
  | { action:'proof'; offerId:string; kind:'answer'|'photo'; value:string }
  | { action: 'scan'; code: string; offerId?:string }
  | { action: 'join'; room: string }
  | { action: 'buy' | 'redeem'; id: string }
) & { signal?: import('../adventures/venue.ts').Signal }
export type Occupancy = Zone & { reserved: number; offered: number; accepted: number; completed: number }
export type Dashboard = { room: string; zones: Occupancy[] }
