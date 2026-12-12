import test from 'node:test'
import assert from 'node:assert/strict'
import { rankOf, levelOf, coinsFor, QUEST_XP } from '../src/passport/rules.ts'
import { QUESTS, STATIONS, ZONES } from '../src/adventures/quests.ts'
import { dayInRomania } from '../worker/db.ts'
import { recommend } from '../worker/zones.ts'
import { deriveSteps } from '../worker/visits.ts'

test('Pragurile cumulative și totalul catalogului', () => {
  assert.deepEqual([0,99,100,299,300,599,600,999,1000,1280].map(levelOf), [1,1,2,2,3,3,4,4,5,5])
  assert.equal(rankOf(200).percent,50)
  assert.equal(rankOf(900).percent,75)
  assert.equal(rankOf(1000).name,'Legendă NIBIRU')
  assert.equal(rankOf(1280).percent,100)
  assert.deepEqual(QUESTS.map(q=>q.xp),[100,150,150,200,350])
  const xp = QUESTS.reduce((a,q)=>a+q.xp, QUEST_XP.promenada)
  assert.deepEqual([xp,coinsFor(xp)],[1000,200])
})

test('Codurile afișelor, zonele, probele și categoriile sunt distincte', () => {
  assert.equal(new Set(STATIONS.map(st=>st.id)).size,STATIONS.length)
  assert.equal(new Set(STATIONS.filter(st=>st.code).map(st=>st.code)).size,6)
  assert.equal(STATIONS.filter(s=>s.quest==='beat').length,5)
  for(const s of STATIONS) assert.ok(ZONES.some(z=>z.id===s.zone))
  for(const q of QUESTS.filter(q=>q.id!=='worlds')) {
    assert.equal(new Set(STATIONS.filter(st=>st.quest===q.id).map(s=>s.step)).size,q.total)
  }
})

test('Recomandări după locuri, preferințe, refuz și preț', () => {
  const p = { steps:[], stamps:[], zones:ZONES.map(z=>({...z,free:z.capacity})) }
  const pick = (options,skip=[]) => recommend(p,options,'2026-12-12',skip)
  assert.equal(pick({interest:'secret'}).quest,'secret')
  assert.equal(pick({id:'beat',freeOnly:true}).id,'basket')
  assert.equal(pick({station:'gaming',freeOnly:true}),undefined)
  const first = pick({id:'summer'})
  assert.notEqual(pick({id:'summer'},[first.id]).id,first.id)
  p.zones.forEach(z=>{z.free=2})
  assert.equal(pick({size:3}),undefined)
  assert.ok(pick({size:2}))
})

test('O zi se schimbă la miezul nopții în România inclusiv vara', () => {
  assert.equal(dayInRomania(Date.parse('2026-07-12T21:30Z')),'2026-07-13')
  assert.equal(dayInRomania(Date.parse('2026-12-12T21:30Z')),'2026-12-12')
})

test('O lume pe zi, cu reatribuire când aceeași categorie este bifată mai târziu', () => {
  const steps = [['food',1],['play',1],['show',2],['show',3],['food',3]]
    .map(([world,d])=>({id:'worlds',world,step:world,day:'2026-12-0'+d}))
  assert.equal(deriveSteps(steps.slice(0,2)).length,1)
  assert.equal(deriveSteps(steps.slice(0,4)).length,2)
  assert.deepEqual(deriveSteps(steps).map(s=>s.step),['play','show','food'])
})
