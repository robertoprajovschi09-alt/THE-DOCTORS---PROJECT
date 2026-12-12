import assert from 'node:assert/strict'
import test from 'node:test'
import worker from '../worker/index.ts'

const call = (path, method = 'GET') => worker.fetch(new Request('https://demo.test' + path, { method }))

test('GET /api/health răspunde cu ora serverului și fără cache', async () => {
  const res = await call('/api/health')
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('Cache-Control'), 'no-store')
  const data = await res.json()
  assert.equal(data.ok, true)
  assert.equal(data.service, 'the-doctors')
  assert.equal(new Date(data.time).toISOString(), data.time)
})

test('Un apel necunoscut din API întoarce o eroare JSON', async () => {
  const res = await call('/api/missing')
  assert.equal(res.status, 404)
  assert.deepEqual(await res.json(), { ok: false, error: 'NOT_FOUND' })
})

test('Ruta de test acceptă doar citire', async () => {
  const res = await call('/api/health', 'POST')
  assert.equal(res.status, 405)
  assert.equal(res.headers.get('Allow'), 'GET')
})

test('GET /api/home livrează catalogul demo și identificatori unici', async () => {
  const res = await call('/api/home')
  assert.equal(res.status, 200)
  const { ok, data } = await res.json()
  assert.equal(ok, true)
  for (const list of ['festivals', 'beerEvents', 'locations', 'actions', 'faqs']) {
    assert.ok(Array.isArray(data[list]) && data[list].length)
  }
  const ids = [...data.festivals, ...data.beerEvents].map(event => event.id)
  assert.equal(new Set(ids).size, ids.length)
  assert.equal(data.festivals[0].id, 'galaxia')
})

test('POST /api/home nu permite rescrierea catalogului', async () => {
  const res = await call('/api/home', 'POST')
  assert.equal(res.status, 405)
  assert.equal(res.headers.get('Allow'), 'GET')
})
