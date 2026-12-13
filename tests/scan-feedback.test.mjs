import { test } from 'node:test'
import assert from 'node:assert/strict'
import { byId } from '../src/adventures/quests.ts'
import { lastCheckpoint, scanFeedback } from '../src/adventures/scanFeedback.ts'

const secret = byId('secret')
const empty = {steps:[], stamps:[], awarded:[], xp:150}
const stop = (station, id='secret') => ({id, station, step:station, earnedAt:'2026-12-13T06:25:00Z'})
const first = {...empty, steps:[stop('museum'),stop('museum','worlds')]}
const second = {...first, steps:[...first.steps,stop('wheel')]}

test('Normal QR shows the saved stop at 1/3 and 2/3 without counting the parallel loyalty visit or awarding XP', () => {
  const a = scanFeedback(empty,first,secret,'museum')
  assert.deepEqual(a.wins,[])
  assert.equal(a.checkpoint.completed,1)
  assert.equal(a.checkpoint.station,'museum')
  assert.equal(a.checkpoint.quest.id,'secret')
  assert.deepEqual(lastCheckpoint(first,secret),a.checkpoint)
  const b = scanFeedback(first,second,secret,'wheel')
  assert.equal(b.checkpoint.completed,2)
  assert.equal(b.checkpoint.station,'wheel')
  assert.deepEqual(b.wins,[])
})

test('Unchanged passports, wrong stations and other series do not trigger a stage animation', () => {
  assert.equal(scanFeedback(first,first,secret,'museum').checkpoint,undefined)
  assert.equal(scanFeedback(empty,first,secret,'brand').checkpoint,undefined)
  assert.equal(scanFeedback(empty,first,byId('summer'),'museum').checkpoint,undefined)
  assert.equal(scanFeedback(empty,empty,secret,'museum').checkpoint,undefined)
})

test('Final QR and single-stop demo QR both show only the confirmed full reward', () => {
  const claim = {id:'secret', earnedAt:stop('museum').earnedAt}
  for (const [before, steps, station] of [[empty,[stop('museum')],'museum'],[second,[...second.steps,stop('brand')],'brand']]) {
    const result = {steps, stamps:[claim], awarded:['secret'], xp:300}
    const {checkpoint,wins} = scanFeedback(before,result,secret,station)
    assert.equal(checkpoint,undefined)
    assert.equal(lastCheckpoint(result,secret),undefined)
    assert.deepEqual(wins.map(w=>[w.quest.id,w.fromXp,w.toXp]),[['secret',150,300]])
  }
})

test('Two confirmed quests keep server order and separate XP balances', () => {
  const stamps = ['secret','worlds'].map(id=>({id,earnedAt:stop('brand').earnedAt}))
  const result = {steps:[...second.steps,stop('brand')],stamps,awarded:['secret','worlds'],xp:650}
  const {wins,checkpoint} = scanFeedback(second,result,secret,'brand')
  assert.equal(checkpoint,undefined)
  assert.deepEqual(wins.map(w=>[w.quest.id,w.fromXp,w.toXp]),[['secret',150,300],['worlds',300,650]])
})
