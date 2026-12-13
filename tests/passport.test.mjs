import { activate, signal, confirmed } from './quest-fixtures.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { getPlatformProxy } from 'wrangler'
import { createHash } from 'node:crypto'
import worker from '../worker/index.ts'
import { byStation,STATIONS } from '../src/adventures/quests.ts'
import { dayInRomania } from '../worker/db.ts'
import { scan } from '../worker/visits.ts'
import { snapshot } from '../worker/passport.ts'

test('Pașaportul comun în D1 · ediția de festival',async t=>{
  const {env,dispose}=await getPlatformProxy({persist:false,remoteBindings:false})
  t.after(()=>dispose())
  const db=env.PASAPORT_DB
  const send=(path,cookie='',body,headers={})=>worker.fetch(new Request('https://demo.test/api/'+path,{
    method:body===undefined?'GET':'POST',
    headers:{Cookie:cookie,'Content-Type':'application/json; charset=utf-8',...headers},
    body:body===undefined?undefined:JSON.stringify(body),
  }),env)
  const data=async (promise,status=200)=>{
    const res=await promise
    const result=await res.json()
    assert.equal(res.status,status,JSON.stringify(result).slice(0,200))
    assert.equal(result.ok,status===200)
    assert.equal(res.headers.get('Cache-Control'),status===404?'no-store':'private, no-store')
    return result.data
  }
  const create=async()=>{
    const res=await send('passport')
    const cookie=res.headers.get('set-cookie')
    for (const flag of ['HttpOnly','Secure','SameSite=Lax','Path=/api']) assert.ok(cookie.includes(flag))
    const p=await data(res)
    assert.deepEqual([p.xp,p.coins,p.level,p.stamps.length,p.steps.length,p.purchases.length],[0,0,1,0,0,0])
    return cookie.split(';')[0]
  }
  const read=c=>data(send('passport',c))
  const act=(c,a,status)=>data(send('action',c,a),status)
  // A confirmed offer fixture lets the reward tests exercise all stations
  // independently of the real-time dispatch order, daily quota and timers.
  async function accepted(cookie,station,now=Date.now()) {
    const hash=passportHash(cookie),st=byStation(station),key=crypto.randomUUID()
    await db.prepare('INSERT OR REPLACE INTO quest_presence(visitor,day,seen,zone,quiet,hot,since,last_offer) VALUES (?,?,?,?,0,0,?,0)')
      .bind(hash,dayInRomania(now),now,st.zone,now).run()
    await db.prepare("INSERT INTO quest_offers(key,visitor,room,zone,series,station,size,created,expires,accepted) VALUES(?,?,'',?,?,?,1,?,?,1)")
      .bind(key,hash,st.zone,st.quest,station,now,now+3600000).run()
    await confirmed(db,key,st)
    return {action:'scan',signal:signal(st.zone,{},now),offerId:key,code:st.code??await issue(station)}
  }
  const visit=async(c,code,status=200)=>{
    const point=STATIONS.find(s=>s.code===code.toUpperCase())
    const body=point && status===200?await accepted(c,point.id):{action:'scan',code}
    return act(c,{...body,xp:50000,coins:900,level:99},status)
  }
  const owner=await create()
  const issue=async station=>(await data(send('operator',owner,{action:'issue',station}))).code
  const passportHash=c=>createHash('sha256').update(c.split('=')[1]).digest('hex')

  await t.test('Promenada și ștampilele vechi rămân valabile, fără dublare',async()=>{
    const c=await create(), path='quests/promenada/claim'
    const headers={'X-Quest-Code':'promenada-p7x3k9'}
    await data(send(path,c),405)
    await data(send(path,'',{},headers),401)
    await data(send(path,c,{}),400)
    await data(send(path,c,{},{...headers,'Sec-Fetch-Site':'cross-site'}),403)
    await data(send(path,c,{},headers),400)
    await act(c,{action:'scan',code:'promenada-p7x3k9'},400)
    const start=await activate(db,{available:false})
    const scans=await Promise.all(Array.from({length:6},()=>act(c,start)))
    assert.equal(scans.at(-1).stamps.length,1)
    assert.ok(scans.every(item=>item.completed && item.xp===50 && item.earnedAt===scans[0].earnedAt))
    assert.deepEqual((await act(c,start)).awarded,[])
    await db.prepare("INSERT INTO quest_claims(passport_hash,quest_id,xp,coins) VALUES (?,'luno',50,10)").bind(passportHash(c)).run()
    await data(send('quests/luno/claim',c,{answer:'LUNO27'}),404)
    await visit(c,'LUNO27',400)
    const p=await read(c)
    assert.deepEqual([p.xp,p.coins,p.level,p.stamps.length],[100,20,2,2])
  })
  await t.test('Etape distincte, scanări simultane și răspuns incorect',async()=>{
    const c=await create()
    await visit(c,'BAD-QR',400)
    await visit(c,'PLANETA27')
    await visit(c,'APUS27')
    const partial=await act(c,{action:'scan',code:'apus27',signal:signal('beach')})
    assert.deepEqual([partial.steps.length,partial.xp],[2,0])
    const body=await accepted(c,'neon')
    const eight=await Promise.all(Array.from({length:8},()=>act(c,body)))
    assert.equal(eight.filter(p=>p.awarded.includes('summer')).length,1)
    assert.ok(eight.every(p=>p.xp===100 && p.coins===20 && p.steps.length===3))
    assert.equal((await read(c)).level,2)
  })
  await t.test('Un cod de comerciant sau de operator poate fi folosit de un singur pașaport',async()=>{
    const [a,b]=await Promise.all([create(),create()])
    const code=await issue('gaming')
    const bodies=await Promise.all([a,b].map(c=>accepted(c,'gaming')))
    const results=await Promise.all([a,b].map((c,i)=>send('action',c,{...bodies[i],code})))
    assert.deepEqual(results.map(r=>r.status).sort(),[200,409])
    const winner=results[0].status===200?a:b
    const repeat=await act(winner,{...bodies[winner===a?0:1],code})
    assert.deepEqual([repeat.xp,repeat.awarded.length,repeat.steps.length],[150,0,2])
    const expired=await issue('basket')
    await db.prepare('UPDATE quest_codes SET expires=0 WHERE code=?').bind(expired).run()
    await visit(winner,expired,400)
    await data(send('operator',owner,{action:'issue',station:'museum'}),400)
  })
  await t.test('Cumpărătura cere produsul corect în fotografie și codul unic de la casă',async()=>{
    const c=await create(),hash=passportHash(c)
    const start=await activate(db,{priorities:['taste'],meal:true,budget:100})
    await act(c,start)
    const {offer}=await act(c,{action:'request',signal:start.signal})
    assert.equal(offer.id,'taste')
    const offerId=offer.key
    await act(c,{action:'accept',offerId,signal:start.signal})
    const purchase={action:'scan',offerId,code:await issue(offer.station)}
    await act(c,purchase,409)
    const {verifyProof}=await import('../worker/proof.ts')
    const context={db,hash,now:Date.now(),room:''}
    const proof={action:'proof',offerId,kind:'photo',value:'data:image/jpeg;base64,'+Buffer.from([255,216,255,...Array(128).fill(0),255,217]).toString('base64')}
    await assert.rejects(verifyProof(context,proof),{status:503})
    await assert.rejects(verifyProof(context,proof,{AI:{run:async()=>({response:'NO'})}}),{status:422})
    await act(c,purchase,409)
    assert.equal((await read(c)).steps.length,0)
    await verifyProof(context,proof,{AI:{run:async()=>({response:'YES'})}})
    await act(c,{...purchase,code:await issue('gaming')},409)
    const saved=await act(c,purchase)
    assert.equal(saved.steps.filter(step=>step.id==='taste').length,1)
    assert.deepEqual((await act(c,purchase)).awarded,[])
  })
  await t.test('Grupuri, ultima rezervare, expirarea și statistici izolate pe sesiune',async()=>{
    const a=await create(), b=await create()
    const {room}=await data(send('operator',owner))
    const cap=(zone,occupancy)=>data(send('operator',owner,{action:'capacity',zone,occupancy}))
    const opening=async open=>data(send('operator',owner,{action:'opening',zone:'museum',open}))
    await cap('museum',39)
    await Promise.all([a,b].map(c=>act(c,{action:'join',room})))
    const request=await activate(db,{size:3})
    await Promise.all([a,b].map(c=>act(c,request)))
    const both=await Promise.all([a,b].map(c=>act(c,{action:'request',signal:request.signal})))
    assert.equal(both.filter(item=>item.offer.station==='museum').length,1)
    const [winner,other]=both[0].offer.station==='museum'?[a,b]:[b,a]
    const first=(await read(winner)).offer
    assert.equal((await act(winner,request)).offer.key,first.key)
    assert.equal((await read(other)).zones.find(z=>z.id==='museum').reserved,3)
    assert.equal((await read(owner)).zones.find(z=>z.id==='museum').occupancy,25)
    await act(winner,{action:'accept',offerId:'wrong'},409)
    const second=(await read(other)).offer
    await db.prepare('UPDATE quest_offers SET expires=0 WHERE key=?').bind(second.key).run()
    await act(other,{action:'accept',offerId:second.key,signal:request.signal},409)
    const proof={action:'scan',code:'COSMOS27',offerId:first.key,signal:signal('museum')}
    await act(winner,proof,409)
    await act(winner,{action:'accept',offerId:first.key,signal:request.signal})
    await act(winner,{...proof,code:'SOLAR27',signal:signal('solia')},409)
    await confirmed(db,first.key,byStation('museum'))
    const final=await act(winner,proof)
    assert.equal(final.offer,null)
    await act(winner,proof)
    const museum=(await data(send('operator',owner))).zones.find(z=>z.id==='museum')
    assert.deepEqual([museum.offered,museum.accepted,museum.completed,museum.reserved],[1,1,1,0])
    await opening(false)
    assert.equal((await read(other)).zones.find(z=>z.id==='museum').open,false)
    await opening(true)
    assert.equal((await act(other,{action:'leave'})).room,null)
  })
  await t.test('Trei zile distincte de festival, niciun bonus acordat în aceeași zi',async()=>{
    const cookie=await create()
    const context={db,hash:passportHash(cookie),room:'',now:Date.parse('2026-07-14T12:00Z')}
    async function confirm(id){
      const a=await accepted(cookie,id,context.now)
      return scan(context,a.code,a.signal,a.offerId)
    }
    await confirm('burger')
    await confirm('museum')
    await confirm('show')
    const p=await snapshot(context)
    assert.equal(p.steps.filter(s=>s.id==='worlds').length,1)
    assert.equal(p.xp,0)
    await act(cookie,{action:'simulate'},400)
    context.now+=86400000
    await confirm('basket')
    context.now+=86400000
    const final=await confirm('show')
    assert.deepEqual(final.awarded,['worlds'])
    assert.equal((await read(cookie)).xp,500)
    assert.equal((await read(cookie)).simulated,false)
  })
  await t.test('Repetiție completă, cele 6 ștampile și oferta BUNZO',async()=>{
    const c=await create()
    await act(c,{action:'simulate'},400)
    await act(c,{action:'buy',id:'bunzo'},400)
    await act(c,await activate(db,{available:false}))
    const base=Date.now()-3*86400000
    for(const [index,id] of ['planet','sunset','neon','museum','brand','wheel','burger','fresh','cake','padel','show'].entries()){
      const now=base+Math.floor(index/3)*86400000
      const a=await accepted(c,id,now)
      await scan({db,hash:passportHash(c),room:'',now},a.code,a.signal,a.offerId)
    }
    const p=await read(c)
    assert.deepEqual([p.level,p.xp,p.coins,p.stamps.length,p.steps.length],[5,1000,200,6,13])
    const shop=await act(c,{action:'buy',id:'bunzo'})
    assert.equal(shop.coins,200)
    assert.equal(shop.purchases[0].id,'bunzo')
  })
  await t.test('Coduri nepermise și date greșite nu acordă puncte',async()=>{
    const c=await create()
    await data(send('action',c,{action:'scan',code:'x'.repeat(2500)}),413)
    await data(send('action',c,{action:'claim',id:'secret'}),400)
    await data(send('action',c,{action:'scan',code:[]} ),400)
    await data(send('action',c,{action:'join',room:'bad'}),400)
    await data(send('action',c,{action:'scan',code:'PLANETA27'},{Origin:'https://other.invalid'}),403)
    await data(send('action',c,{action:'offer',size:0}),400)
    assert.equal((await read(c)).xp,0)
  })
})

test('Un incident D1 nu afișează un succes fals și nu returnează erori interne',async()=>{
  const res=await worker.fetch(new Request('https://demo.test/api/passport'),{PASAPORT_DB:{prepare(){throw new Error('confidential')}}})
  assert.equal(res.status,503)
  assert.ok(!(await res.text()).includes('confidential'))
})
