import { useSyncExternalStore } from 'react'
import { activeDemo, scopedKey } from '../demo/session.ts'
import { buildAlternatives, VARIANTS, type Variant } from './itineraries.ts'
import { buildPlan, type Answers, type Plan } from './plan.ts'

export type Saved = { answers: Answers; plan: Plan; variant?: Variant }
const key = scopedKey('nibiru.planner')

export function makePlan(answers: Answers, variant: Variant = 'Echilibrat'): Saved {
  if (!activeDemo) return { answers, plan: buildPlan(answers) }
  const plan = buildAlternatives(answers, activeDemo).find(p => p.variant === variant)!
  return { answers, plan, variant }
}

function loadPlan(): Saved | null {
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const data = JSON.parse(raw)
      if (!activeDemo) return data
      if (VARIANTS.includes(data.variant)) return makePlan(data.answers, data.variant)
    }
  } catch { /* se poate folosi și fără stocare */ }
  return null
}

let saved = loadPlan()
const listeners = new Set<() => void>()
export function savePlan(value: Saved | null) {
  saved = value
  try {
    if (!value) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(activeDemo
      ? { answers: value.answers, variant: value.variant }
      : value))
  } catch { /* sesiune fără stocare */ }
  listeners.forEach(l => l())
}

// Nu suprascriem o alegere anterioară. Alex începe fără plan și după resetarea demonstrației.
if (!saved && activeDemo?.variant) savePlan(makePlan(activeDemo.planner, activeDemo.variant))

export const useSavedPlan = () => useSyncExternalStore(l => (listeners.add(l), () => listeners.delete(l)), () => saved)
