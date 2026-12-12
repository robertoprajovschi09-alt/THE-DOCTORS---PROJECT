import { useSyncExternalStore } from 'react'
import { activeDemo } from '../demo/session.ts'
import type { DemoPerson } from '../demo/people.ts'
import type { Series } from '../passport/types.ts'

export const GROUPS = { singur: 'Singur', cuplu: 'Cuplu', familie: 'Familie', prieteni: 'Prieteni' }
export const INTERESTS = {
  muzica: 'Muzică', mancare: 'Gastronomie', aventura: 'Aventură', relaxare: 'Relaxare', distractie: 'Distracție',
}
export type Group = keyof typeof GROUPS
export type Interest = keyof typeof INTERESTS
export type Visit = {
  group: Group
  size: number
  interests: Interest[]
  when: 'acum' | 'date' | 'decid'
  from: string | null
  to: string | null
}

export const DEMO_DATE = '2027-07-19'
export const FIRST_DAY = '2027-06-01'
export const LAST_DAY = '2027-09-30'
export const defaultSize = { singur: 1, cuplu: 2, familie: 4, prieteni: 3 }

function day(d: unknown): d is string {
  return typeof d === 'string' && d >= FIRST_DAY && d <= LAST_DAY &&
    /^2027-0[6-9]-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d
}

export function isVisit(data: unknown): data is Visit {
  if (!data || typeof data !== 'object') return false
  const { group, size, interests, when, from, to } = data as Visit
  if (typeof group !== 'string' || !Object.hasOwn(GROUPS, group)) return false
  if (!Number.isInteger(size) || size > 6 || (group === 'cuplu' || group === 'singur' ? size !== defaultSize[group] : size < 2)) return false
  if (!Array.isArray(interests) || !interests.length || interests.length > 3 || new Set(interests).size !== interests.length ||
    !interests.every(id => typeof id === 'string' && Object.hasOwn(INTERESTS, id))) return false
  if (when === 'acum') return from === DEMO_DATE && to === DEMO_DATE
  if (when === 'decid') return from === null && to === null
  return when === 'date' && day(from) && day(to) && to >= from
}

// Interests rank suggestions, never grant XP or select a demo identity.
const taste: Record<Group, string> = { familie: 'BUNZO', singur: 'CRISPO', cuplu: 'SOLIA', prieteni: 'LUNO' }
const first: Record<Group, Series> = { familie: 'secret', singur: 'beat', cuplu: 'summer', prieteni: 'beat' }
const empty = { muzica: [], artisti: [], mancare: [], atractii: [], recompense: [], spectacole: [] }
function guestAnswers(): DemoPerson['answers'] {
  try {
    const saved = JSON.parse(localStorage.getItem('nibiru.passport.answers.v1') ?? 'null')
    if (saved && Object.keys(empty).every(key => Array.isArray(saved[key]) && saved[key].length <= 50 &&
      saved[key].every((v: unknown) => typeof v === 'string' && v.length <= 100))) return saved
  } catch { /* Optional, the booklet still works without storage. */ }
  return empty
}

export function visitPerson(v: Visit): DemoPerson {
  const { group, size, interests } = v
  const answers = guestAnswers()
  const priority: Record<Interest, Series> = {
    muzica: group === 'familie' ? 'secret' : 'summer',
    mancare: 'taste', aventura: group === 'familie' ? 'secret' : 'beat',
    relaxare: group === 'familie' ? 'secret' : 'summer', distractie: first[group],
  }
  const quests = Array.from(new Set<Series>([...interests.map(i => priority[i]), first[group], 'summer', 'secret', 'taste'])).slice(0, 3)
  const brands: Record<string, string> = { 'Burgeri': 'BUNZO', 'Crispy chicken': 'CRISPO', Pizza: 'LUNO', 'Fresh bowls': 'SOLIA', 'Fructe de mare': 'MAREA' }
  const restaurant = answers.mancare.map(food => brands[food]).find(brand => typeof brand === 'string') ?? taste[group]
  const wish = interests[0] === 'relaxare' ? 'c' : interests[0] === 'aventura' && group !== 'familie' ? 'b' : 'a'
  return {
    id: 'visitor', name: GROUPS[group], kind: group === 'prieteni' ? 'singur' : group, size,
    restaurant, answers, quests, xp: 0, variant: null,
    planner: {
      from: v.from ?? '', to: v.to ?? '', time: [], budget: [], company: [group === 'singur' ? 'a' : group === 'prieteni' ? 'c' : 'b'],
      avoid: ['a'], wish: [wish], other: {},
    },
  }
}

const key = 'nibiru.visit.v1'
function read() {
  if (activeDemo) return null
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? 'null')
    return isVisit(raw) ? raw : null
  } catch { return null }
}
let current = read()
const listeners = new Set<() => void>()
function subscribe(callback: () => void) {
  listeners.add(callback)
  return () => { listeners.delete(callback) }
}
export const getVisit = () => current
export const useVisit = () => useSyncExternalStore(subscribe, getVisit)
export function saveVisit(v: Visit | null) {
  if (activeDemo || (v !== null && !isVisit(v))) return false
  let stored = false
  try {
    if (v) localStorage.setItem(key, JSON.stringify(v))
    else localStorage.removeItem(key)
    stored = true
  } catch { /* Keep this visit in memory if persistence is unavailable. */ }
  current = v
  listeners.forEach(fn => fn())
  return stored
}
if (typeof window !== 'undefined') window.addEventListener('storage', event => {
  if (event.key === key || event.key === null) {
    current = read()
    listeners.forEach(fn => fn())
  }
})
