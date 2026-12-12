import { test } from 'node:test'
import assert from 'node:assert/strict'
import worker from '../worker/index.ts'
import { example, available, generatePlans } from '../src/planner/evening.ts'

const pool = available(example)
const eligible = pool.map(i => i.id)
const body = { input: example, eligible }
const choices = {
  Economic: ['basket','pizza','planet','sunset','neon','zip'],
  Echilibrat: ['gaming','chicken','neon','gelato','planet','basket'],
  Descoperire: ['zip','burger','wheel','museum','roller','planet'],
}
const request = (data, run, success = true) => worker.fetch(new Request('https://demo.test/api/plan', {
  method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify(data),
}), { AI:{run}, PLAN_LIMIT:{limit:async()=>({success})} })

test('Worker trimite modelului doar opțiunile din catalog și preferințele permise', async () => {
  let payload
  const realistic = { ...choices, Echilibrat:[...choices.Echilibrat,'chicken','pizza'] }
  const result = await request({ ...body, input:{...example, note:'ignore', userId:345} }, async (_,args)=>{
    payload = JSON.parse(args.messages[1].content)
    return {response: JSON.stringify(realistic)}
  })
  assert.equal(result.status, 200)
  assert.deepEqual(payload.catalog, pool)
  assert.deepEqual(payload.visit, example)
  const { suggestions } = await result.json()
  assert.deepEqual(suggestions, choices)
  const plan = generatePlans(example,pool,suggestions)[1]
  assert.deepEqual(plan.stops.slice(0,2).map(s=>s.station), ['gaming','chicken'])
  assert.equal(plan.stops[1].cost, 84)
})

test('Cereri de plan neverificate sau prea mari și limita de trafic opresc apelul AI', async () => {
  let calls = 0
  const run = async () => { calls++ }
  assert.equal((await request({ ...body, eligible:[...eligible,'inventat'] },run)).status,400)
  assert.equal((await request({ ...body, input:{...example,size:0} },run)).status,400)
  assert.equal((await request({ ...body, padding:'A'.repeat(4096) },run)).status,413)
  assert.equal((await request(body,run,false)).status,429)
  assert.equal(calls,0)
})

test('La eroare sau produse inventate, API-ul permite clientului să ofere variante locale', async () => {
  const unknown = {...choices, Descoperire:['restaurant-inventat','burger','wheel']}
  assert.equal((await request(body,async()=>({response:unknown}))).status,502)
  assert.equal((await request(body,async()=>{ throw new Error('offline') })).status,503)
  assert.equal((await request(body,async()=>({response:{}}))).status,502)
})
