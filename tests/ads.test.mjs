import test from 'node:test'
import assert from 'node:assert/strict'
import { estimate, pickSponsored, audienceSize } from '../src/ads/adsData.ts'

const c = (id, mode, foods, status = 'active') => ({ id, mode, foods, status, stats: {} })

test('Descoperire aduce cele mai multe afișări, Economic cele mai ieftine vizite', () => {
  const eco = estimate('economic', 100, 7), bal = estimate('balanced', 100, 7), dis = estimate('discovery', 100, 7)
  assert.ok(dis.impressions < eco.impressions) // la același buget, descoperirea e mai scumpă pe afișare…
  assert.ok(audienceSize(['pizza'], ['evening'], 'discovery') > audienceSize(['pizza'], ['evening'], 'economic')) // …dar ajunge la mai mulți oameni
  assert.ok(eco.costPerVisit < bal.costPerVisit && bal.costPerVisit < dis.costPerVisit)
})

test('zona liniștită face afișările mai ieftine', () => {
  assert.ok(estimate('balanced', 100, 1, true).cpm < estimate('balanced', 100, 1, false).cpm)
})

test('planificatorul alege campania potrivită cu pașaportul', () => {
  const list = [c('d', 'discovery', ['burger']), c('e', 'economic', ['pizza']), c('p', 'balanced', ['seafood'], 'paused')]
  assert.equal(pickSponsored(list, ['pizza']).campaign.id, 'e')
  assert.equal(pickSponsored(list, ['seafood']).campaign.id, 'd') // cea pe pauză nu apare; Descoperire apare oricui
  assert.equal(pickSponsored([c('e', 'economic', ['pizza'])], ['burger']), null)
})
