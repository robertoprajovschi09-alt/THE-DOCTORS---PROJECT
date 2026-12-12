import test from 'node:test'
import assert from 'node:assert/strict'
import { getPlatformProxy } from 'wrangler'
import { createHash } from 'node:crypto'
import worker from '../worker/index.ts'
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
  const visit=(c,code,status)=>act(c,{action:'scan',code,xp:50000,coins:900,level:99},status)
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
    const scans=await Promise.all(Array.from({length:6},()=>data(send(path,c,{},headers))))
    assert.equal(scans.filter(item=>item.awarded).length,1)
    assert.ok(scans.every(item=>item.completed && item.xp===50 && item.earnedAt===scans[0].earnedAt))
    assert.deepEqual((await visit(c,'promenada-p7x3k9')).awarded,[])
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
    const partial=await visit(c,'apus27')
    assert.deepEqual([partial.steps.length,partial.xp],[2,0])
    const eight=await Promise.all(Array.from({length:8},()=>visit(c,'NEON27')))
    assert.equal(eight.filter(p=>p.awarded.includes('summer')).length,1)
    assert.ok(eight.every(p=>p.xp===100 && p.coins===20 && p.steps.length===3))
    assert.equal((await read(c)).level,2)
  })
  await t.test('Un cod de comerciant sau de operator poate fi folosit de un singur pașaport',async()=>{
    const [a,b]=await Promise.all([create(),create()])
    const code=await issue('gaming')
    const results=await Promise.all([a,b].map(c=>send('action',c,{action:'scan',code})))
    assert.deepEqual(results.map(r=>r.status).sort(),[200,409])
    const winner=results[0].status===200?a:b
    const repeat=await visit(winner,code)
    assert.deepEqual([repeat.xp,repeat.awarded.length,repeat.steps.length],[150,0,2])
    const expired=await issue('basket')
    await db.prepare('UPDATE quest_codes SET expires=0 WHERE code=?').bind(expired).run()
    await visit(winner,expired,400)
    await data(send('operator',owner,{action:'issue',station:'museum'}),400)
  })
  await t.test('Grupuri, ultima rezervare, expirarea și statistici izolate pe sesiune',async()=>{
    const a=await create(), b=await create()
    const {room}=await data(send('operator',owner))
    const cap=(zone,occupancy)=>data(send('operator',owner,{action:'capacity',zone,occupancy}))
    const opening=async open=>data(send('operator',owner,{action:'opening',zone:'museum',open}))
    await cap('museum',90)
    await Promise.all([a,b].map(c=>act(c,{action:'join',room})))
    const request={action:'offer',id:'secret',station:'museum',size:3}
    const res=await Promise.all([a,b].map(c=>send('action',c,request)))
    assert.deepEqual(res.map(r=>r.status).sort(),[200,409])
    const [winner,other]=res[0].status===200?[a,b]:[b,a]
    const first=(await read(winner)).offer
    assert.equal(first.station,'museum')
    assert.equal((await act(winner,request)).offer.key,first.key)
    assert.equal((await read(other)).zones.find(z=>z.id==='museum').free,0)
    assert.equal((await read(owner)).zones.find(z=>z.id==='museum').occupancy,25)
    await act(winner,{action:'accept',offerId:'wrong'},409)
    await act(winner,{action:'release',offerId:first.key})
    const second=await act(other,request)
    await db.prepare('UPDATE quest_offers SET expires=0 WHERE key=?').bind(second.offer.key).run()
    await act(other,{action:'accept',offerId:second.offer.key},409)
    await act(winner,request)
    await visit(winner,'COSMOS27',409)
    await act(winner,{action:'accept'})
    await visit(winner,'SOLAR27',409)
    const final=await visit(winner,'COSMOS27')
    assert.equal(final.offer,null)
    await visit(winner,'COSMOS27')
    const museum=(await data(send('operator',owner))).zones.find(z=>z.id==='museum')
    assert.deepEqual([museum.offered,museum.accepted,museum.completed,museum.free],[3,1,1,3])
    await Promise.all(['museum','wheel','solia'].map(z=>cap(z,100)))
    await act(other,{action:'offer',id:'secret'},409)
    await cap('museum',20)
    await act(other,request)
    await opening(false)
    assert.equal((await read(other)).offer,null)
    await act(other,request,409)
    await opening(true)
    assert.ok((await act(other,request)).offer)
    assert.equal((await act(other,{action:'leave'})).room,null)
  })
  await t.test('Trei zile distincte de festival, niciun bonus acordat în aceeași zi',async()=>{
    const cookie=await create()
    const context={db,hash:passportHash(cookie),room:'',now:Date.parse('2026-07-14T12:00Z')}
    const code1=await issue('burger'), code2=await issue('show')
    await scan(context,code1)
    await scan(context,'COSMOS27')
    await scan(context,code2)
    const p=await snapshot(context)
    assert.equal(p.steps.filter(s=>s.id==='worlds').length,1)
    assert.equal(p.xp,0)
    await act(cookie,{action:'simulate'},400)
    context.now+=86400000
    await scan(context,await issue('basket'))
    context.now+=86400000
    const final=await scan(context,await issue('show'))
    assert.deepEqual(final.awarded,['worlds'])
    assert.equal((await read(cookie)).xp,500)
    assert.equal((await read(cookie)).simulated,false)
  })
  await t.test('Repetiție completă, cele 6 ștampile și oferta BUNZO',async()=>{
    const c=await create()
    const rehearsal=await act(c,{action:'simulate'})
    assert.deepEqual([rehearsal.simulated,rehearsal.xp,rehearsal.steps.length],[true,0,2])
    await act(c,{action:'simulate'},400)
    await act(c,{action:'buy',id:'bunzo'},400)
    for (const code of ['promenada-p7x3k9','PLANETA27','APUS27','NEON27','COSMOS27','SOLAR27','ORBITA27']) await visit(c,code)
    for (const station of ['burger','chicken','fresh','cake','padel','show']) await visit(c,await issue(station))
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
