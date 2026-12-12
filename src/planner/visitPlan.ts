import { GROUPS, visitPerson, type Visit } from '../visit/profile.ts'
import type { Answers } from './plan.ts'

export function groupLabel(a: Answers) {
  return a.group && (a.group === 'singur' ? GROUPS.singur : GROUPS[a.group] + ' · ' + a.size + ' persoane')
}

export function withGroup(answers: Answers, group: Visit['group'], count = answers.size ?? 2): Answers {
  const size = group === 'singur' ? 1 : group === 'cuplu' ? 2 : Math.max(2, Math.min(6, count))
  const company = group === 'singur' ? 'a' : group === 'prieteni' ? 'c' : 'b'
  return { ...answers, group, size, company: [company] }
}

export function prefill(v: Visit): Answers {
  return withGroup({ ...visitPerson(v).planner, from: v.from, to: v.to }, v.group, v.size)
}

// Indicii din chestionarul complet. Calendarul rămâne accesibil prin „Modifică”.
export function plannerSteps(v: Visit | null) {
  return v ? (v.from && v.to ? [1, 2] : [0, 1, 2]) : [0, 1, 2, 3, 4, 5]
}

export function visitKey(v: Visit) {
  return JSON.stringify([v.group, v.size, v.when, v.from, v.to, v.interests])
}
