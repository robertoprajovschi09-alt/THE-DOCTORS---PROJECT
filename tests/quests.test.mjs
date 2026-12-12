import test from 'node:test'
import assert from 'node:assert/strict'
import { coinsFor, norm } from '../src/passport/rules.ts'
import { QUESTS, levelOf, nextQuest, victory, rewardsFor } from '../src/adventures/quests.ts'

const byId = id => QUESTS.find(q => q.id === id)
const base = { done: [], skipped: [] }

test('normalizarea păstrează răspunsurile indiferent de litere mari, diacritice sau spații', () => {
  assert.equal(norm('Roata Panoramică'), 'roatapanoramica')
  assert.equal(norm(' orbita '), 'orbita')
  assert.notEqual(norm('planeta'), norm('ORBITA'))
})

test('aceleași sume pe card și la fiecare prag de nivel', () => {
  assert.deepEqual(QUESTS.map(q => coinsFor(q.xp)), [10, 8, 12, 10, 6])
  const first = victory(byId('luno'), 50, '2026-12-12T10:00:00Z')
  assert.equal(first.reward, null)
  const second = victory(byId('luno'), 100, '2026-12-12T10:00:00Z')
  assert.equal(second.fromXp, 50)
  assert.equal(second.reward, rewardsFor(2)[0])
  assert.equal(rewardsFor(3).length, 2)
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
