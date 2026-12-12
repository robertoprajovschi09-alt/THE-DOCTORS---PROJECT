import { activate, signal } from './quest-fixtures.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { getPlatformProxy } from 'wrangler'
import worker from '../worker/index.ts'
import { PEOPLE } from '../src/demo/people.ts'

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
  const guest = await send(null, await activate(env.PASAPORT_DB,{available:false}))
  assert.equal(guest.xp, 50)
  await send('missing', undefined, 400)
  await send('unknown', { action: 'buy', id: 'fries' }, 400)
  const offers = []
  for (const [id, xp, coins, level, group, quest] of [
    [family, 100, 20, 2, 4, 'secret'], [alex, 0, 0, 1, 1, 'beat'], [pair, 600, 120, 4, 2, 'summer'],
  ]) {
    const data = await send(id)
    assert.deepEqual([data.xp, data.coins, data.level], [xp, coins, level])
    assert.deepEqual([data.offer, data.stamps, data.purchases, data.steps], [null, [], [], []])
    const { offer } = await send(id,await activate(env.PASAPORT_DB,{size:group,priorities:[quest],budget:100}))
    assert.deepEqual([offer.size, offer.id], [group, quest])
    offers.push(offer.key)
  }
  assert.equal(new Set(offers).size, 3)
  assert.equal((await send(family)).offer.key, offers[0])
  assert.equal((await send(null)).offer, null)
  await send(pair, { action: 'buy', id: 'vip5', xp: 1000, level: 5 }, 400)
  const order = await send(family, { action: 'buy', id: 'fries', cost: 0 })
  assert.equal(order.coins, 10)
  assert.equal(order.purchases.length, 1)
  await send(alex, { action: 'redeem', id: 'fries' }, 400)
  await send(family, { action: 'buy', id: 'vip5' }, 400)
  const redeemed = await send(family, { action: 'redeem', id: 'fries' })
  assert.ok(redeemed.purchases[0].usedAt)
  const separate = await send(family, undefined, 200, other)
  assert.deepEqual([separate.purchases, separate.coins, separate.offer], [[], 20, null])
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
  assert.equal(rerouted.purchases[0].code, order.purchases[0].code)
})
