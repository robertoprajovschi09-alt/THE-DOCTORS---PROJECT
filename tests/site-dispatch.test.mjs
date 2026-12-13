import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getPlatformProxy } from 'wrangler'
import worker from '../worker/index.ts'
import { demoPacket, askDispatcher } from '../worker/dispatch.ts'
import { readyForOffers } from '../worker/heat.ts'
import { familyHeat } from '../src/operator/familyHeat.ts'
import { ZONES, byStation } from '../src/adventures/quests.ts'
import { simulate, snapshot as frame } from '../src/operator/crowd/model.ts'
import { snapshot } from '../worker/passport.ts'
import { activate as start, observe } from '../worker/questGate.ts'
import { reserve, decide } from '../worker/zones.ts'
import { activate } from './quest-fixtures.mjs'
import { ensureTables } from '../worker/db.ts'

const key=crypto.randomUUID()
const auth={N8N_URL:'https://test.invalid',QUEST_DISPATCH_KEY:key}
async function fixture(t){
  const {env,dispose}=await getPlatformProxy({persist:false,remoteBindings:false})
  t.after(dispose)
  const db=env.PASAPORT_DB
  await ensureTables(db)
  const secret=crypto.randomUUID()
  const bindings={...env,QUEST_DEMO_HEAT_TOKEN:secret,QUEST_HEAT_TOKEN:crypto.randomUUID()}
  const post=async (at,enabled=true,values={},demo=true,token=demo?secret:bindings.QUEST_HEAT_TOKEN)=>{
    const zones=ZONES.map(({id})=>({id,open:true,occupancy:values[id]??({south:95,museum:25,solia:29}[id]??80)}))
    return worker.fetch(new Request('https://demo.test/api/quests/heat'+(demo?'/demo':''),{method:'POST',
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({at,enabled,zones})}),bindings)
  }
  const get=async()=> (await worker.fetch(new Request('https://demo.test/api/quests/heat/demo'),bindings)).json()
  return {db,post,get,secret}
}
test('Separare Heat Sync pe site · lot complet, prag strict, ordine și oprire independente',async t=>{
  const {post,db,get,secret}=await fixture(t)
  const now=Date.now(), c={hash:'visitor',room:'',db,now,feed:true}
  assert.equal((await get()).status,'WAITING')
  assert.equal((await post(now,true,{},true,'wrong')).status,403)
  assert.equal((await post(now,true,{},false,secret)).status,403)
  assert.equal((await post(now,true,{south:104})).status,400)
  assert.deepEqual(await (await post(now)).json(),{ok:true,updated:true})
  const heat=await get()
  assert.equal(heat.zones.length,16)
  assert.deepEqual(familyHeat(heat).stops.map(s=>s.load),[38,49])
  assert.equal((await (await post(now,false)).json()).updated,false)
  assert.equal(await readyForOffers(c),false)
  assert.equal((await snapshot(c)).zones.find(z=>z.id==='south').occupancy,22)
  await post(now,true,{south:91},false)
  await post(now+1,true,{solia:30})
  assert.equal(familyHeat(await get()).proposed,1)
  await post(now+2,false)
  assert.equal((await get()).status,'STOPPED')
  assert.equal(await readyForOffers(c),true)
  assert.equal((await snapshot(c)).zones.find(z=>z.id==='south').occupancy,91)
  await post(now+3,true)
  await post(now+4,false,{},false)
  assert.equal((await get()).status,'ACTIVE')
  assert.equal(await readyForOffers(c),false)
})

function answer(packet,ids){
  return {version:1,ok:true,status:'RANKED',requestId:packet.requestId,heatAt:packet.at,
    sent:false,reserved:false,modelStatus:'VALIDATED',decisions:packet.groups.map((g,i)=>{
      const s=byStation(ids[i])
      return {key:g.key,size:g.size,from:g.from,action:'PROPOSE',source:'ai',stationId:s?.id,zoneId:s?.zone,questId:s?.quest}
    })}
}
test('Dispatcher · doar opțiuni admise, corelare, limită și simulare fără rezervări',async t=>{
  const packet=demoPacket()
  assert.equal(packet.zones.length,16)
  assert.deepEqual(packet.groups.map(g=>g.from),['south','solia','neon'])
  assert(!JSON.stringify(packet).match(/Popescu|Alex|Maria|David|H10-|START-/))
  assert(packet.groups.every(g=>g.candidates.every(c=>c.id!=='show'&&c.etaSec>0)))
  let transform=body=>body
  const mock=t.mock.method(globalThis,'fetch',async(url,init)=>{
    assert.equal(url,'https://test.invalid/webhook/nibiru/d1/quest-dispatch')
    assert.equal(init.headers['X-Dispatch-Key'],key)
    const b=JSON.parse(init.body)
    return Response.json(transform(answer(b,['wheel','basket','sunset'])))
  })
  const post=async (allowed=true)=>worker.fetch(new Request('https://demo.test/api/quests/dispatch/demo',{
    method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}),
    {...auth,DISPATCH_LIMIT:{limit:async()=>({success:allowed})}}).then(r=>r.json())
  assert.equal((await post(false)).reason,'LIMIT')
  assert.equal(mock.mock.callCount(),0)
  const r=await post()
  assert.equal(r.source,'n8n')
  assert.equal(mock.mock.calls[0].arguments[1].redirect,'manual')
  assert.equal(r.picks[0].source,'n8n-ai')
  const sim=simulate(undefined,r.picks)
  assert.equal(sim.featured[0].station.id,'wheel')
  assert.equal(frame(sim,sim.end).arrived,690)
  mock.mock.mockImplementationOnce(async()=>Response.redirect('https://redirect.invalid/',307))
  assert.equal(await askDispatcher(auth,packet),null)
  assert.equal(mock.mock.callCount(),2)
  transform=body=>({...body,requestId:'old'})
  assert.equal(await askDispatcher(auth,packet),null)
  transform=body=>{body.decisions[0].stationId='show';return body}
  assert.equal(await askDispatcher(auth,packet),null)
  transform=body=>{body.decisions[0].action='WAIT';return body}
  assert.equal((await post()).hold,true)
  transform=()=>{throw new Error('timeout')}
  assert.equal((await post()).source,'local')
  const fallback=await worker.fetch(new Request('https://demo.test/api/quests/dispatch/demo',{
    method:'POST',headers:{'Content-Type':'application/json'}}),{...auth,
      DISPATCH_LIMIT:{limit:async()=>({success:true})},
      AI:{run:async()=>({response:{ids:['museum','basket','sunset']}})}})
  assert.equal((await fallback.json()).source,'workers-ai')
})

test('Redistribuirea începe strict peste 50%, după 15 s, cu reverificare la rezervare',async t=>{
  const {db,post}=await fixture(t)
  const now=Date.now(),c={hash:'q',room:'',db,now:now-920000,feed:false}
  const a=await activate(db,{size:1},'south',c.now)
  await start(c,a.code,a.signal)
  const read=async()=>observe(c,a.signal,await snapshot(c))
  await reserve(c,await read(),await snapshot(c))
  await decide(c,false,(await snapshot(c)).offer.key)
  c.now=now
  await post(now,true,{south:50},false)
  assert.equal(await read(),null)
  await post(now+1,true,{south:51},false)
  c.now+=1
  assert.equal(await read(),null)
  c.now+=14999
  assert.equal(await read(),null)
  c.now++
  const window=await read(), progress=await snapshot(c)
  assert.equal(window.reason,'crowd')
  await post(now+2,true,{south:50},false)
  await reserve(c,window,progress)
  assert.equal((await snapshot(c)).offer,null)
  await post(now+3,true,{south:51},false)
  await reserve(c,window,await snapshot(c))
  assert.ok((await snapshot(c)).offer)
})

test('Dispatcher vizitatori · validează din nou datele când feed-ul se schimbă în timpul apelului',async t=>{
  const {db,post}=await fixture(t)
  const now=Date.now(),c={hash:'v',room:'',db,now:now-950000,feed:false}
  const a=await activate(db,{size:1},'south',c.now)
  await start(c,a.code,a.signal)
  const read=async()=>observe(c,a.signal,await snapshot(c))
  await reserve(c,await read(),await snapshot(c))
  await decide(c,false,(await snapshot(c)).offer.key)
  c.feed=true
  await post(now-25000,true,{south:95,beach:26,court:25},false)
  c.now=now-20000
  assert.equal(await read(),null)
  c.now=now
  const window=await read(),progress=await snapshot(c)
  let changed=false,requested
  const fake=t.mock.method(globalThis,'fetch',async(url,init)=>{
    requested=JSON.parse(init.body)
    if(!changed){
      await post(now,true,{south:95,beach:26,court:25},false)
      changed=true
    }
    return Response.json(answer(requested,['basket']))
  })
  const env={...auth,DISPATCH_LIMIT:{limit:async()=>({success:true})}}
  await reserve(c,window,progress,env)
  assert.equal(fake.mock.callCount(),1)
  assert.equal(requested.groups.length,1)
  assert(requested.groups[0].candidates.some(s=>s.id==='basket'))
  assert.equal((await snapshot(c)).offer,null)
  await reserve(c,window,await snapshot(c),env)
  assert.equal((await snapshot(c)).offer.station,'basket')
})
