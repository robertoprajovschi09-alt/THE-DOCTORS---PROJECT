import { activate, signal, confirmed } from './quest-fixtures.mjs'
import test from 'node:test'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { getPlatformProxy } from 'wrangler'
import worker from '../worker/index.ts'
import { PEOPLE } from '../src/demo/people.ts'

test('Într-o filă nouă pornește Familia Popescu. O alegere explicită se păstrează în filă', async t => {
  const keys = ['window', 'sessionStorage']
  const originals = keys.map(k => Object.getOwnPropertyDescriptor(globalThis, k))
  t.after(() => keys.forEach((k,i) => {
    if (originals[i]) Object.defineProperty(globalThis, k, originals[i])
    else Reflect.deleteProperty(globalThis, k)
  }))
  const data = new Map()
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  }
  const browser = { addEventListener() {}, history: { replaceState() {} }, location: { reload() {} } }
  Object.defineProperty(globalThis, 'window', { configurable: true, value: browser })
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: storage })
  const load = label => import('../src/demo/session.ts?' + label)
  const family = await load('first')
  assert.equal(family.identity.id, 'familia_popescu')
  assert.notEqual(family.suffix, '.familia_popescu')
  for (const id of ['alex_explorer', 'maria_david', 'mara', 'daria']) {
    family.switchProfile({id})
    const selected = await load(id)
    assert.equal(selected.identity.id, id)
    assert.equal(selected.suffix, '.' + id)
  }
  family.switchProfile(family.identity)
  assert.equal((await load('return')).suffix, family.suffix)
  storage.setItem('nibiru.demo.profile.v1', 'unknown')
  assert.equal((await load('invalid')).identity.id, 'familia_popescu')
  storage.getItem = () => { throw new Error('Storage disabled') }
  assert.equal((await load('blocked')).identity.id, 'familia_popescu')
})

test('Profilurile păstrează pașapoarte, coduri, rezervări și solduri separate în D1', async t => {
  const { env, dispose } = await getPlatformProxy({ persist: false, remoteBindings: false })
  t.after(() => dispose())
  const first = () => worker.fetch(new Request('https://demo.test/api/passport'), env)
  const cookie = (await first()).headers.get('set-cookie').split(';')[0]
  const other = (await first()).headers.get('set-cookie').split(';')[0]
  async function send(person, action, status = 200, client = cookie, operator = false) {
    const headers = { cookie: client, 'Content-Type': 'application/json' }
    if (person) headers['X-Nibiru-Demo'] = person
    const path = operator ? 'operator' : action ? 'action' : 'passport'
    const result = await worker.fetch(new Request('https://demo.test/api/' + path, {
      method: action ? 'POST' : 'GET', headers, body: JSON.stringify(action),
    }), env)
    const body = await result.json()
    assert.equal(result.status, status, JSON.stringify(body.error))
    return body.data
  }
  const [family, alex, pair] = PEOPLE.map(p => p.id)
  // A previous rehearsal on the same device must not pre-activate this one.
  const legacy = createHash('sha256').update(cookie.split('=')[1] + ':demo:' + family).digest('hex')
  await env.PASAPORT_DB.prepare("INSERT INTO quest_claims (passport_hash,quest_id,xp,coins) VALUES (?,'promenada',50,10)").bind(legacy).run()
  const guest = await send(null, await activate(env.PASAPORT_DB,{available:false}))
  assert.equal(guest.xp, 50)
  await send('missing', undefined, 400)
  await send('unknown', { action: 'buy', id: 'fries' }, 400)
  const offers = []
  for (const [id, xp, coins, level, group, quest] of [
    [family, 100, 300, 2, 4, 'secret'], [alex, 0, 0, 1, 1, 'beat'], [pair, 600, 120, 4, 2, 'summer'],
  ]) {
    const data = await send(id)
    assert.deepEqual([data.xp, data.coins, data.level], [xp, coins, level])
    assert.deepEqual([data.offer, data.stamps, data.purchases, data.steps], [null, [], [], []])
    assert.deepEqual([data.gate.active, data.gate.total, data.completed], [false, 0, false])
    const start=await activate(env.PASAPORT_DB,{size:group,priorities:[quest],budget:100})
    const activated = await send(id,start)
    assert.deepEqual([activated.offer, activated.xp, activated.coins], [null, xp + 50, coins + 10])
    const { offer } = await send(id,{action:'request',signal:start.signal})
    assert.deepEqual([offer.size, offer.id], [group, quest])
    offers.push(offer.key)
  }
  assert.equal(new Set(offers).size, 3)
  assert.equal((await send(family)).offer.key, offers[0])
  assert.equal((await send(null)).offer, null)
  await send(pair, { action: 'buy', id: 'vip5', xp: 1000, level: 5 }, 400)
  const order = await send(family, { action: 'buy', id: 'fries', cost: 0 })
  assert.equal(order.coins, 290)
  assert.equal(order.purchases.length, 1)
  await send(alex, { action: 'redeem', id: 'fries' }, 400)
  await send(family, { action: 'buy', id: 'vip5' }, 400)
  const redeemed = await send(family, { action: 'redeem', id: 'fries' })
  assert.ok(redeemed.purchases[0].usedAt)
  const separate = await send(family, undefined, 200, other)
  assert.deepEqual([separate.purchases, separate.coins, separate.offer], [[], 300, null])
  const voucher = await send(family, { action: 'buy', id: 'bunzo-duo' })
  assert.equal(voucher.coins, 230)
  assert.equal((await send(family)).coins, 230)
  const primary = await send(null)
  assert.deepEqual([primary.xp, primary.coins, primary.purchases, primary.stamps], [50, 10, [], guest.stamps])
  const room = (await send(null, undefined, 200, cookie, true)).room
  assert.equal((await send(alex, undefined, 200, cookie, true)).room, room)
  await send(family, { action: 'join', room })
  assert.equal((await send(alex)).room, null)
  assert.equal((await send(family)).room, room)
  await send(null, { action: 'capacity', zone: 'museum', occupancy: 100 }, 200, cookie, true)
  await send(null,{action:'capacity',zone:'solia',occupancy:29},200,cookie,true)
  const pulse={action:'pulse',signal:signal('south',{size:4,priorities:['secret','summer']})}
  const ready=async()=>{
    await env.PASAPORT_DB.prepare('UPDATE quest_offers SET created=created-3600001 WHERE size=4').run()
    await env.PASAPORT_DB.prepare('UPDATE quest_presence SET quiet=3600001,last_offer=coalesce((SELECT max(created) FROM quest_offers WHERE visitor=quest_presence.visitor),0)').run()
  }
  await ready()
  const alternative = (await send(family,pulse)).offer
  assert.deepEqual([alternative.id, alternative.station, alternative.size], ['secret', 'brand', 4])
  for (const zone of ['museum','wheel','solia']) {
    await send(null, { action: 'opening', zone, open: false }, 200, cookie, true)
  }
  await ready()
  const rerouted = await send(family,pulse)
  assert.equal(rerouted.offer.id, 'summer')
  assert.equal(rerouted.offer.size, 4)
  assert.equal(rerouted.purchases.find(p => p.id === 'fries').code, order.purchases[0].code)
})

test('QR de final demo · profilul, oprirea și acceptarea sunt obligatorii. O singură recompensă.', async t => {
  const { env, dispose } = await getPlatformProxy({ persist: false, remoteBindings: false })
  t.after(() => dispose())
  const db = env.PASAPORT_DB
  const { demoFinishCode, byStation } = await import('../src/adventures/quests.ts')
  const base = 'https://demo.test/api/'
  const cookie = (await worker.fetch(new Request(base+'passport'),env)).headers.get('set-cookie').split(';')[0]
  async function send(person, action, status = 200) {
    const headers = { cookie, 'Content-Type': 'application/json' }
    if(person)headers['X-Nibiru-Demo']=person
    const response=await worker.fetch(new Request(base+(action?'action':'passport'),{
      headers,method:action?'POST':'GET',body:JSON.stringify(action),
    }),env)
    const result=await response.json()
    assert.equal(response.status,status,result.error)
    return result.data
  }
  for(const [id,size,priorities,station,code,xp] of [
    ['familia_popescu',4,['secret','summer','taste'],'museum','DEMO-FAM-MUSEUM',150],
    ['alex_explorer',1,['beat','secret','taste'],'museum','DEMO-ALEX-MUSEUM',150],
    ['maria_david',2,['summer','taste','worlds'],'sunset','DEMO-DUO-SUNSET',100],
  ]) {
    const request=await activate(db,{size,priorities})
    await send(id,request)
    const before=await send(id,{action:'request',signal:request.signal})
    assert.equal(before.offer.station,station)
    assert.equal(demoFinishCode(id,byStation(station)),code)
    const offerId=before.offer.key
    const claim={action:'scan',code,offerId}
    await send(id,claim,409)
    await send(id,{action:'accept',offerId,signal:request.signal})
    for(const other of [null,'mara','daria',id==='alex_explorer'?'familia_popescu':'alex_explorer']){
      await send(other,claim,403)
    }
    await send(id,{...claim,code:demoFinishCode(id,byStation('wheel'))},409)
    await send(id,{...claim,offerId:'expired'},409)
    await send(id,claim,409)
    await confirmed(db,offerId,byStation(station))
    const [one,two]=await Promise.all([send(id,claim),send(id,claim)])
    assert.deepEqual([...one.awarded,...two.awarded],[before.offer.id])
    assert.deepEqual((await send(id,claim)).awarded,[])
    const after=await send(id)
    assert.equal(after.offer,null)
    assert.equal(after.simulated,true)
    assert.equal(after.gate.total,1)
    assert.equal(after.steps.length,1)
    assert.equal(after.steps[0].station,station)
    assert.equal(after.xp,before.xp+xp)
    assert.equal(after.coins,before.coins+xp/5)
  }
  assert.equal(await db.prepare('SELECT count(*) AS n FROM quest_visits WHERE simulated=0').first('n'),0)
  assert.equal(demoFinishCode('familia_popescu',byStation('pizza')),undefined)
  assert.equal(demoFinishCode('mara',byStation('museum')),undefined)
})
