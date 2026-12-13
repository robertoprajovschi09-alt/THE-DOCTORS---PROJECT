import test from 'node:test'
import assert from 'node:assert/strict'
import { getPlatformProxy } from 'wrangler'
import worker from '../worker/index.ts'
import { ensureTables,dayInRomania } from '../worker/db.ts'
import { snapshot } from '../worker/passport.ts'
import { reserve,decide,operator,switchRoom } from '../worker/zones.ts'
import { activate as start, observe, stop } from '../worker/questGate.ts'
import { activate,signal } from './quest-fixtures.mjs'

const noon=Date.parse('2026-07-14T12:00Z')
async function fixture(t) {
  const {env,dispose}=await getPlatformProxy({persist:false,remoteBindings:false})
  t.after(()=>dispose())
  const db=env.PASAPORT_DB
  await ensureTables(db)
  const host={db,hash:'host',room:'',now:noon}
  const {room}=await operator(host)
  const cap=(zone,occupancy)=>operator(host,{action:'capacity',zone,occupancy})
  const guest=async(hash='guest',size=4)=>{
    const c={db,hash,room:'',now:noon}
    await switchRoom(c,room)
    const a=await activate(db,{size},'south',c.now)
    await start(c,a.code,a.signal)
    return c
  }
  async function pulse(c,zone='south',options={}) {
    const s=signal(zone,{size:4,...options},c.now)
    const p=await snapshot(c)
    const w=await observe(c,s,p)
    if(w)await reserve(c,w,p)
    return snapshot(c)
  }
  return {db,host,cap,guest,pulse,env}
}

test('QR fără GPS, Cere quest, ghicitoare, poză verificată și cod final',async t=>{
  const {db,env}=await fixture(t)
  const get=await worker.fetch(new Request('https://demo.test/api/passport'),env)
  const cookie=get.headers.get('set-cookie').split(';')[0]
  let verdict='NO'
  const ai={run:async(model,input)=>{
    assert.match(model,/scout/)
    assert.match(input.messages[1].content[0].text,/planet/)
    return {response:verdict}
  }}
  async function api(body,status){
    const res=await worker.fetch(new Request('https://demo.test/api/action',{method:'POST',
      headers:{cookie,'Content-Type':'application/json','X-Quest-Photo':body.kind==='photo'?'1':'0'},body:JSON.stringify(body)}),{PASAPORT_DB:db,AI:ai})
    const json=await res.json()
    assert.equal(res.status,status,json.error)
    return json.data
  }
  const a=await activate(db,{size:4})
  await api({action:'pulse',signal:a.signal},403)
  await api({action:'scan',code:'COSMOS27',signal:signal('museum')},403)
  await api({...a,code:'COSMOS27'},400)
  await api({...a,signal:undefined},403)
  await api({...a,signal:signal('south',{visible:false})},403)
  await api({...a,code:'START-AAAAAAAAAAAAAAAA'},403)
  const expired=await activate(db,{},'south',Date.now()-300000)
  await api({...a,code:expired.code},403)
  await api({action:'request',signal:a.signal},403)
  const arrival=await api(a,200)
  assert.equal(arrival.offer,null)
  assert.equal(arrival.gate.total,0)
  assert.equal((await api({action:'pulse',signal:a.signal},200)).offer,null)
  const initial=await api({action:'request',signal:a.signal},200)
  assert.equal((await api({action:'request',signal:a.signal},200)).offer.key,initial.offer.key)
  assert.equal(initial.gate.total,1)
  assert.equal(initial.gate.zone,'south')
  assert.equal(initial.offer.station,'museum')
  assert.equal(initial.offer.accepted,false)
  const other=await activate(db,{size:4},'neon')
  const same=await api(other,200)
  assert.equal(same.offer.key,initial.offer.key)
  assert.equal(same.gate.zone,'south')
  assert.equal(initial.xp,50)
  const current=await api(a,200)
  assert.equal(initial.offer.key,current.offer.key)
  const offerId=initial.offer.key
  await api({action:'accept',offerId},403)
  await api({action:'accept',offerId,signal:a.signal},200)
  const claim={action:'scan',code:'COSMOS27',offerId}
  await api({...claim,code:'SOLAR27'},409)
  await api({...claim,offerId:'other'},409)
  await api({...claim,proofs:2},409)
  const answer={action:'proof',offerId,kind:'answer',value:'  MARTE! '}
  const photo={...answer,kind:'photo',value:'data:image/jpeg;base64,'+Buffer.from([255,216,255,...Array(2048).fill(0),255,217]).toString('base64')}
  await api(photo,409)
  await api({...answer,value:'Venus'},422)
  await api({...answer,offerId:'wrong'},409)
  assert.equal((await api(answer,200)).offer.proofs,1)
  await api(claim,409)
  await api({...photo,value:'data:image/jpeg;base64,a'},400)
  await api(photo,422)
  verdict='unknown'
  await api(photo,503)
  await api(claim,409)
  verdict='YES'
  const verified=await api(photo,200)
  assert.equal(verified.offer.proofs,2)
  assert.equal(verified.xp,initial.xp)
  assert.equal(verified.steps.length,0)
  await api(photo,409)
  for(let i=0;i<2;i++){
    const p=await api(claim,200)
    assert.equal(p.gate.zone,'museum')
    assert.equal(p.steps.filter(s=>s.id==='secret').length,1)
    assert.equal(p.xp,50)
    assert.equal(p.offer,null)
  }
  const left=await api({action:'stop'},200)
  assert.equal(left.gate.active,false)
  await api({action:'pulse',signal:signal('south')},403)
  assert.equal((await api(a,200)).offer,null)
  assert.equal((await api(a,200)).gate.total,1)
})

test('Ecranul scanat determină zona. Datele de poziție trimise de un client vechi sunt ignorate',async t=>{
  const {db}=await fixture(t)
  for(const zone of ['south','neon','solia']) {
    const c={db,hash:zone,room:'',now:noon}
    const a=await activate(db,{size:1,priorities:[],zone:'other',consent:false,fix:null},zone,noon)
    await start(c,a.code,a.signal)
    const p=await snapshot(c)
    assert.equal(p.gate.zone,zone)
    const w=await observe(c,a.signal,p)
    assert.equal(w.source,zone)
    await reserve(c,w,p)
    const after=await snapshot(c)
    assert.ok(after.offer)
    assert.equal(after.gate.total,1)
  }
})

test('Un ceas de 60 de minute observate, fără acumulare în fundal',async t=>{
  const {guest,pulse}=await fixture(t)
  const c=await guest()
  const a=await pulse(c)
  await decide(c,false,a.offer.key)
  c.now+=2*3600000
  assert.equal((await pulse(c)).offer,null)
  for(let i=1;i<=59;i++){
    c.now+=60000
    assert.equal((await pulse(c)).offer,null)
  }
  c.now+=60000
  assert.equal((await pulse(c,'south',{available:false})).offer,null)
  const next=await pulse(c)
  assert.equal(next.gate.total,2)
  assert.notEqual(next.offer.key,a.offer.key)
  assert.equal((await pulse(c)).offer.key,next.offer.key)
})

test('Trei familii în aceeași sesiune. Două ecrane sub 50%, nicio invitație la spectacol',async t=>{
  const {guest,pulse,cap,host}=await fixture(t)
  await cap('south',25);await cap('solia',29)
  for(const id of ['beach','neon','court','rink','gaming','zip','luno','marea','crispo'])await cap(id,80)
  const families=await Promise.all(['a','b','c','d'].map(id=>guest(id)))
  for(const c of families) {
    const first=await pulse(c)
    await decide(c,false,first.offer.key)
    c.now+=900000
    assert.equal((await pulse(c)).offer,null)
  }
  await cap('south',95)
  for(const c of families){
    assert.equal((await pulse(c)).offer,null)
    c.now+=20000
  }
  await host.db.prepare("UPDATE quest_presence SET zone='stage' WHERE visitor=?").bind(families[3].hash).run()
  assert.equal((await pulse(families[3])).offer,null)
  const booked=await Promise.all(families.slice(0,3).map(c=>pulse(c)))
  assert.deepEqual(booked.map(p=>p.offer?.station??'-').sort(),['-','brand','museum'])
  const board=await operator(host)
  assert.equal(board.zones.reduce((n,z)=>n+z.reserved,0),8)
  const museum=board.zones.find(z=>z.id==='museum')
  assert.equal(Math.round(museum.occupancy+100*museum.reserved/museum.capacity),38)
  const solia=board.zones.find(z=>z.id==='solia')
  assert.equal(solia.occupancy+100*solia.reserved/solia.capacity,49)
  await cap('solia',30)
  const i=booked.findIndex(p=>p.offer?.station==='brand')
  await assert.rejects(decide(families[i],true,booked[i].offer.key,signal('south',{size:4},families[i].now)))
  assert.equal((await snapshot(families[i])).offer,null)
  await cap('south',25)
  const waiting=families[booked.findIndex(p=>!p.offer)]
  assert.equal((await pulse(waiting)).offer,null)
})

test('Cota zilnică include prima ofertă, refuzurile și expirările. Concurență la 4/5 și o nouă zi',async t=>{
  const {guest,pulse,cap,db}=await fixture(t)
  await cap('south',95)
  const c=await guest()
  for(let i=1;i<=4;i++) {
    const p=await pulse(c)
    assert.equal(p.gate.total,i)
    assert.ok(p.offer)
    if(i%2)await decide(c,false,p.offer.key)
    c.now+=900001
    assert.equal((await pulse(c)).offer,null)
    c.now+=20000
  }
  await Promise.all(Array.from({length:6},()=>pulse(c)))
  const last=await snapshot(c)
  assert.equal(last.gate.total,5)
  await decide(c,true,last.offer.key,signal('south',{size:4},c.now))
  assert.equal((await snapshot(c)).offer.accepted,true)
  await decide(c,false,last.offer.key)
  await stop(c)
  c.now+=3600000
  const a=await activate(db,{},'south',c.now)
  await start(c,a.code,a.signal)
  assert.equal((await pulse(c)).offer,null)
  c.now+=30000
  assert.equal((await pulse(c)).offer,null)
  assert.equal((await snapshot(c)).gate.total,5)
  c.now+=86400000
  assert.notEqual(dayInRomania(c.now),last.gate.day)
  await assert.rejects(pulse(c))
  const b=await activate(db,{},'south',c.now)
  await start(c,b.code,b.signal)
  assert.equal((await pulse(c)).gate.total,1)
})

test('Heat Zones · date agregate autentificate, expirare și oprire',async t=>{
  const {env,db}=await fixture(t)
  const {readyForOffers}=await import('../worker/heat.ts')
  const now=Date.now()
  const e={...env,QUEST_HEAT_TOKEN:'test-only'}
  const ctx={db,now,room:'',hash:'pilot',feed:true}
  const submit=(at,enabled=true,secret='test-only')=>worker.fetch(new Request('https://demo.test/api/quests/heat',{
    method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},
    body:JSON.stringify({at,enabled,zones:[{id:'south',open:true,occupancy:95},{id:'museum',open:true,occupancy:25}]})
  }),e)
  assert.equal(await readyForOffers(ctx),false)
  assert.equal((await submit(now,true,'wrong')).status,403)
  assert.equal((await submit(now-70000)).status,400)
  assert.ok((await (await submit(now)).json()).updated)
  assert.equal((await (await submit(now-1000,false)).json()).updated,false)
  assert.ok(await readyForOffers(ctx))
  const snap=await snapshot(ctx)
  assert.equal(snap.zones.find(z=>z.id==='south').occupancy,95)
  assert.equal(snap.zones.find(z=>z.id==='solia').open,false)
  assert.equal(await readyForOffers({...ctx,now:now+60000}),false)
  assert.ok((await (await submit(now+1,false)).json()).updated)
  assert.equal(await readyForOffers(ctx),false)
})
