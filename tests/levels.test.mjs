import test from 'node:test'
import assert from 'node:assert/strict'
import { LEVELS, levelsCrossed, rankOf, QUEST_XP } from '../src/passport/rules.ts'

test('Each XP threshold unlocks its own voucher once, including a multi-level scan', () => {
  assert.deepEqual(LEVELS.map(l => l.xp), [0,100,300,600,1000])
  assert.equal(new Set(LEVELS.map(l => l.voucher).filter(Boolean)).size, 4)
  for (const [i, {xp}] of LEVELS.entries()) {
    assert.equal(rankOf(xp).level, i+1)
    assert.equal(rankOf(xp).percent, i===4 ? 100 : 0)
    assert.deepEqual(levelsCrossed(xp-1, xp), i===0 ? [] : [i+1])
    assert.deepEqual(levelsCrossed(xp, xp), [])
  }
  assert.deepEqual(levelsCrossed(100, 600), [3,4])
  assert.deepEqual(levelsCrossed(250, 300), [3])
  assert.deepEqual(levelsCrossed(600, 100), [])
  assert.deepEqual(levelsCrossed(1000, 1300), [])
})

test('Activation plus all five live quests reaches the final level', () => {
  const {promenada, summer, secret, beat, taste, worlds} = QUEST_XP
  const total = promenada + summer + secret + beat + taste + worlds
  assert.equal(total, LEVELS.at(-1).xp)
  assert.deepEqual(levelsCrossed(0, total), [2,3,4,5])
  assert.equal(rankOf(total).target, undefined)
  assert.equal(rankOf(350).target - 350, 250)
})
