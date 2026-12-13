import test from 'node:test'
import assert from 'node:assert/strict'
import { getPlatformProxy } from 'wrangler'
import worker from '../worker/index.ts'
import { byStation, ZONES } from '../src/adventures/quests.ts'
import { activate, signal } from './quest-fixtures.mjs'

const family='familia_popescu'
async function visitor(t) {
  const {env,dispose}=await getPlatformProxy({persist:false,remoteBindings:false})
  t.after(()=>dispose())
  const bindings={...env,QUEST_DEMO_HEAT_TOKEN:crypto.randomUUID(),QUEST_DISPATCH_KEY:crypto.randomUUID(),
    N8N_URL:'https://test.invalid',DISPATCH_LIMIT:{limit:async()=>({success:true})}}
  const api='https://demo.test/api/'
  const cookie=(await worker.fetch(new Request(api+'passport'),bindings)).headers.get('set-cookie').split(';')[0]
  const payload=signal('south',{size:4,family:true,priorities:['secret','summer','taste'],likes:['museum','wheel','unlisted']})
  async function send(action,who=family,status=200) {
    const headers={cookie,'Content-Type':'application/json'}
    if(who)headers['X-Nibiru-Demo']=who
    const response=await worker.fetch(new Request(api+(action?'action':'passport'),{method:action?'POST':'GET',headers,
      body:action?JSON.stringify({signal:payload,...action}):undefined}),bindings)
    const result=await response.json()
    assert.equal(response.status,status,result.error)
    return result.data
  }
  const qr=await activate(env.PASAPORT_DB,payload)
  const packets=[]
  let reply='museum'
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    const b=JSON.parse(init.body)
    packets.push(b)
    const g=b.groups[0],s=byStation(reply)
    const d={key:g.key,size:g.size,from:g.from,action:s?'PROPOSE':reply,source:'ai',stationId:s?.id,zoneId:s?.zone,questId:s?.quest}
    return Response.json({version:1,ok:true,status:'RANKED',requestId:b.requestId,heatAt:b.at,
      sent:false,reserved:false,modelStatus:'VALIDATED',decisions:[d]})
  })
  return {send,qr,packets,pick:id=>{reply=id}}
}

test('QR → Cere quest folosește pașaportul curent și harta Operator, fără date de identificare',async t=>{
  const {send,qr,packets}=await visitor(t)
  await send({action:'request'},family,403)
  await send(qr)
  assert.equal((await send({action:'pulse'})).offer,null)
  assert.equal(packets.length,0)
  const p=await send({action:'request'})
  const {groups,zones}=packets[0]
  assert.equal(groups.length,1)
  assert.equal(groups[0].size,4)
  assert.equal(groups[0].kind,'familie')
  assert.deepEqual(groups[0].likes.sort(),['museum','wheel'])
  assert.deepEqual(groups[0].priorities,['secret','summer','taste'])
  assert.equal(zones.length,16)
  assert.equal(zones.find(z=>z.id==='south').occupancy,98)
  assert(!JSON.stringify(packets).match(/popescu|START-|cookie|unlisted/i))
  assert(groups[0].candidates.every(({id,etaSec})=>etaSec>0 && !['zip','gaming','padel','show','planet','brand','neon'].includes(id)))
  assert.deepEqual([p.offer.selection,p.offer.station,p.offer.matched,p.offer.originLoad,p.offer.destinationLoad],['n8n-ai','museum',true,98,25])
  assert.deepEqual((await send()).offer,p.offer)
  assert.equal((await send({action:'request'})).offer.key,p.offer.key)
  assert.equal(packets.length,1)
  await send({action:'demoMove',zone:'beach'})
  const accepted=await send({action:'accept',offerId:p.offer.key})
  assert.equal(accepted.offer.accepted,true)
  assert.equal((await send({action:'demoMove',zone:'museum'})).offer.key,p.offer.key)
  assert.equal(packets.length,1)
})

test('GPS demo cere QR, acceptă 16 zone, păstrează pauza și emite o singură invitație după 15 s',async t=>{
  const {send,qr,packets,pick}=await visitor(t)
  let time=Date.now()
  t.mock.method(Date,'now',()=>time)
  const move=(zone,skipRest=false)=>({action:'demoMove',zone,skipRest})
  await send(move('south'),family,403)
  await send(qr,null)
  await send(move('south'),null,403)
  await send(qr)
  await send(move('parking'),family,400)
  await send({...move('museum'),signal:{visible:false}},family,403)
  for(const z of ZONES)assert.equal((await send(move(z.id))).gate.zone,z.id)
  await send({action:'request'})
  assert.equal(packets.length,0)
  await send(move('south'))
  const first=await send({action:'request'})
  await send(move('south',true),family,409)
  await send({action:'release',offerId:first.offer.key})
  assert.ok((await send(move('museum'))).gate.nextRequest)
  assert.equal((await send(move('museum',true))).gate.nextRequest,undefined)
  time+=20000
  assert.equal((await send({action:'pulse'})).offer,null)
  await send(move('stage'))
  time+=16000
  assert.equal((await send({action:'pulse'})).offer,null)
  await send(move('neon'))
  time+=12000
  const arrival=await send(move('solia'))
  assert.equal(arrival.message,'')
  assert.equal(arrival.gate.crowdAt,time+15000)
  time+=14999
  assert.equal((await send({action:'pulse'})).offer,null)
  pick('wheel')
  time+=1
  const p=await send({action:'pulse'})
  assert.equal(packets.length,2)
  assert.equal(packets[1].groups[0].from,'solia')
  assert.equal(p.offer.station,'wheel')
  assert.equal(p.offer.selection,'n8n-ai')
  assert.equal(p.gate.total,2)
  assert.equal(p.xp,first.xp)
  assert.equal((await send({action:'pulse'})).offer.key,p.offer.key)
  assert.equal((await send(undefined,null)).gate.zone,'south')
})

test('n8n poate amâna o cerere a vizitatorului, o alegere invalidă nu primește eticheta AI',async t=>{
  const {send,qr,packets,pick}=await visitor(t)
  await send(qr,null)
  for(const answer of ['WAIT','EXCLUDE']){
    pick(answer)
    const r=await send({action:'request'},null)
    assert.equal(r.offer,null)
    assert.equal(r.gate.total,0)
    assert.match(r.message,/n8n/)
  }
  pick('zip')
  const fallback=await send({action:'request'},null)
  assert.equal(packets.length,3)
  assert.equal(fallback.offer.selection,'local')
  assert.notEqual(fallback.offer.station,'zip')
})
