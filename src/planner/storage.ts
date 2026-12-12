import { useSyncExternalStore } from 'react'
import { activeDemo, scopedKey } from '../demo/session.ts'
import { getVisit, useVisit, visitPerson, type Visit } from '../visit/profile.ts'
import { buildAlternatives, VARIANTS, type Variant } from './itineraries.ts'
import { buildPlan, type Answers, type Plan } from './plan.ts'
import { visitKey } from './visitPlan.ts'

export type Saved = { answers: Answers; plan: Plan; variant?: Variant }
const key = scopedKey('nibiru.planner')
const visitSlot = 'nibiru.planner.visit.v1'

export function makePlan(answers: Answers, variant: Variant = 'Echilibrat'): Saved {
  const visit = getVisit()
  const person = visit ? visitPerson(visit) : activeDemo
  if (!person) return { answers, plan: buildPlan(answers) }
  const plan = buildAlternatives(answers, person).find(p => p.variant === variant)!
  return { answers, plan, variant }
}

function loadPlan(visit: Visit | null): Saved | null {
  try {
    const raw = localStorage.getItem(visit ? visitSlot : key)
    if (raw) {
      const data = JSON.parse(raw)
      if (!visit && !activeDemo) return data
      if (visit && data.visit !== visitKey(visit)) return null
      if (VARIANTS.includes(data.variant)) return makePlan(data.answers, data.variant)
    }
  } catch { /* se poate folosi și fără stocare */ }
  return null
}

// Un singur plan personalizat, separat de planul inițial al vizitatorului.
// Redeschiderea formularului și editarea profilului nu șterg niciun plan.
const plans = new Map<string, { id: string; value: Saved | null }>()
export function currentPlan(visit = getVisit()) {
  const slot = visit ? visitSlot : key
  const id = visit ? visitKey(visit) : key
  const existing = plans.get(slot)
  if (existing?.id === id) return existing.value
  const value = loadPlan(visit)
  plans.set(slot, { id, value })
  return value
}
const listeners = new Set<() => void>()
export function savePlan(value: Saved | null) {
  const visit = getVisit()
  const slot = visit ? visitSlot : key
  const id = visit ? visitKey(visit) : key
  plans.set(slot, { id, value })
  try {
    if (!value) localStorage.removeItem(slot)
    else localStorage.setItem(slot, JSON.stringify(activeDemo || visit
      ? { answers: value.answers, variant: value.variant, visit: visit ? id : undefined }
      : value))
  } catch { /* sesiune fără stocare */ }
  listeners.forEach(l => l())
}

if (activeDemo?.variant && !currentPlan(null)) savePlan(makePlan(activeDemo.planner, activeDemo.variant))

export function useSavedPlan() {
  const visit = useVisit()
  return useSyncExternalStore(l => (listeners.add(l), () => listeners.delete(l)), () => currentPlan(visit))
}
