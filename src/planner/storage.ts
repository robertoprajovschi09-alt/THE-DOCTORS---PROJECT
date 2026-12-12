import { useSyncExternalStore } from 'react'
import { activeDemo, scopedKey } from '../demo/session.ts'
import { getVisit, useVisit, visitPerson, type Visit } from '../visit/profile.ts'
import { buildAlternatives, VARIANTS, type Itinerary, type Variant } from './itineraries.ts'
import { buildPlan, type Answers, type Plan } from './plan.ts'
import { validInput, itemById, type PlanInput } from './evening.ts'
import { visitKey } from './visitPlan.ts'

type Evening = { input: PlanInput; index: number; source: 'ai' | 'local' }
export type Saved = { answers: Answers; plan: Plan; variant?: Variant; evening?: Evening }
export type SavedEvening = Omit<Saved, "plan" | "evening"> & { evening: Evening; plan: Itinerary }
export function isEvening(data: Saved | null): data is SavedEvening {
  if (!data?.evening || !validInput(data.evening.input) || !VARIANTS.includes(data.variant!)) return false
  const { index } = data.evening
  const plan = data.plan as Itinerary
  return plan?.variant === data.variant && Array.isArray(plan.stops) && Number.isInteger(index) &&
    index >= 0 && index < plan.stops.length && plan.stops.every(stop => {
      const item = itemById(stop?.station)
      return item && item.pin === stop.pin && item.price * data.evening!.input.size === stop.cost
    })
}
const key = scopedKey('nibiru.planner')
const visitSlot = scopedKey('nibiru.planner.visit.v1')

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
      if (visit && data.visit !== visitKey(visit)) return null
      if (data.evening) return isEvening(data) ? data : null
      if (!visit && !activeDemo) return data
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
    else localStorage.setItem(slot, JSON.stringify(value.evening
      ? { ...value, visit: visit ? id : undefined }
      : activeDemo || visit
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
