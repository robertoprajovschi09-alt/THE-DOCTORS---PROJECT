import { ZONES } from './quests.ts'
import type { Series } from '../passport/types.ts'

export type Signal = { visible: boolean; available: boolean; minutes: number
  size: number; priorities: Series[]; budget: number; meal: boolean; family: boolean; next?: string }
export const screens = ['south','solia','neon']
export const screenLabel = (id: string) => ZONES.find(z => z.id === id)?.name ?? 'Promenada'
export const activationPattern = /^START-[A-Z2-9]{16}$/
export const protectedAreas = ['stage','arena','beraria','fool','gateWest','gateEast']
