import type { Progress, Result } from '../passport/types.ts'
import { byId, byStation, type Quest, type Win } from './quests.ts'

export type Checkpoint = {
  quest: Quest
  station: string
  completed: number
  earnedAt: string
}

type Saved = Pick<Progress, 'steps' | 'stamps'>

// Replay only what is already recorded in this passport. No claim is made here.
export function lastCheckpoint(saved: Saved, quest: Quest): Checkpoint | undefined {
  if (saved.stamps.some(s => s.id === quest.id)) return
  const steps = saved.steps.filter(s => s.id === quest.id)
  const last = steps.at(-1)
  if (!last || !byStation(last.station) || steps.length >= quest.total) return
  return { quest, station: last.station, completed: steps.length, earnedAt: last.earnedAt }
}

export function scanFeedback(before: Saved, result: Pick<Result, 'awarded' | 'xp' | 'steps' | 'stamps'>, quest: Quest, station?: string) {
  const wins: Win[] = []
  const awarded = result.awarded.map(byId).filter((q): q is Quest => !!q)
  let xp = result.xp - awarded.reduce((sum, q) => sum + q.xp, 0)
  for (const q of awarded) {
    const saved = result.stamps.find(s => s.id === q.id)
    if (saved) wins.push({quest:q, fromXp:xp, toXp:xp+q.xp, earnedAt:saved.earnedAt, station})
    xp += q.xp
  }

  // A normal QR can close one stop without awarding the whole series.
  // Never celebrate a duplicate scan, a different station or the parallel loyalty step.
  const checkpoint = lastCheckpoint(result, quest)
  const count = before.steps.filter(s => s.id === quest.id).length
  const fresh = checkpoint && checkpoint.station === station && checkpoint.completed > count
  return { wins, checkpoint: fresh ? checkpoint : undefined }
}
