import { ZONES } from './quests.ts'
import type { Selection, Series } from '../passport/types.ts'

export type Signal = { visible: boolean; available: boolean; minutes: number
  size: number; likes?:string[]; priorities: Series[]; budget: number; meal: boolean; family: boolean; next?: string }
export const selectionLabel=(method?:Selection)=>method==='n8n-ai'?'AI · n8n':method==='n8n-local'?'Reguli · n8n':method==='local'?'Reguli locale':''
export const screens = ['south','solia','neon']
export const screenLabel = (id: string) => ZONES.find(z => z.id === id)?.name ?? 'Promenada'
export const activationPattern = /^START-[A-Z2-9]{16}$/
export const protectedAreas = ['stage','arena','beraria','fool','gateWest','gateEast']
