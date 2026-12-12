import test from 'node:test'
import assert from 'node:assert/strict'
import { QUESTS, isRight, levelOf, nextQuest } from '../src/adventures/quests.ts'

const byId = id => QUESTS.find(q => q.id === id)
const base = { inNibiru: true, xp: 60, np: 0, done: [], skipped: [], offer: null, active: null, rewards: [] }

test('răspunsurile se compară fără diacritice, majuscule și spații', () => {
  assert.ok(isRight(byId('roata'), 'Roata Panoramică'))
  assert.ok(isRight(byId('parola'), ' orbita '))
  assert.ok(!isRight(byId('parola'), 'planeta'))
})

test('nivelul crește la fiecare 100 XP', () => {
  assert.equal(levelOf(99), 1)
  assert.equal(levelOf(110), 2)
})

test('cere quest: întâi cele neîncepute, apoi cele refuzate, apoi nimic', () => {
  assert.equal(nextQuest(base).id, 'luno')
  assert.equal(nextQuest({ ...base, skipped: ['luno'] }).id, 'roata')
  const others = QUESTS.map(q => q.id).filter(id => id !== 'quiz')
  assert.equal(nextQuest({ ...base, done: others, skipped: ['quiz'] }).id, 'quiz')
  assert.equal(nextQuest({ ...base, done: QUESTS.map(q => q.id) }), null)
})

test('recompensa gratuită vine doar la nivelurile 5, 10, 15', async () => {
  const { REWARD_EVERY, levelOf } = await import('../src/adventures/quests.ts')
  const crosses = (from, to) => Math.floor(levelOf(to) / REWARD_EVERY) > Math.floor(levelOf(from) / REWARD_EVERY)
  assert.ok(crosses(360, 410))   // nivel 4 → 5
  assert.ok(!crosses(410, 520))  // 5 → 6
  assert.ok(crosses(880, 960))   // 9 → 10
})

test('shop-ul se schimbă lunea la miezul nopții', async () => {
  const { nextReset } = await import('../src/adventures/quests.ts')
  const r = nextReset(new Date(2026, 11, 12, 15)) // sâmbătă
  assert.equal(r.getDay(), 1)
  assert.equal(r.getDate(), 14)
  assert.equal(r.getHours(), 0)
})
