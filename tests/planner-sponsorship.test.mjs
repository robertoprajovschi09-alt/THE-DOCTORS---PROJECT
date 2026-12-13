import test from 'node:test'
import assert from 'node:assert/strict'
import { available, demoZones, example, generatePlans, itemById, replacement } from '../src/planner/evening.ts'
import { recommendMeals } from '../src/planner/recommendations.ts'

const campaign={id:'c1',status:'active',mode:'balanced',foods:['pizza'],company:['friends','couple'],slots:['evening'],offer:{title:'A doua pizza -50%'}}
const family={...example,group:'familie',size:4,favorites:['burger','pizza','wheel','museum']}
const sponsored=plan=>plan.stops.find(s=>s.sponsorship)
const variants=(input,zones=demoZones,campaigns=[campaign],ranking)=>{
  const pool=available(input,zones)
  const base=generatePlans(input,pool,ranking)
  const original=structuredClone(base)
  const plans=recommendMeals(base,pool,input,campaigns,['pizza'])
  assert.deepEqual(original,base)
  assert.deepEqual(plans[0],base[0])
  for(const [i,p] of plans.entries()){
    assert.equal(p.total,p.stops.reduce((v,s)=>v+s.cost,0))
    assert.equal(p.stops.length,new Set(p.stops.map(s=>s.pin)).size)
    assert.ok(p.stops.filter(s=>s.sponsorship).length<=1)
    assert.deepEqual(p.stops.map(s=>s.time),original[i].stops.map(s=>s.time))
    for(const [j,stop] of p.stops.entries()){
      assert.equal(stop.cost,input.size*itemById(stop.station).price)
      assert.ok(pool.some(it=>it.id===stop.station && it.pin===stop.pin))
      if(stop.sponsorship)assert.equal(stop.sponsorship.venue,stop.pin)
      else assert.deepEqual(stop,original[i].stops[j])
    }
  }
  return plans
}

test('Economic rămâne organic, celelalte două variante includ restaurante demo diferite, cu sau fără AI',()=>{
  for(const ranking of [undefined,{Economic:['basket','pizza'],Echilibrat:['wheel','burger'],Descoperire:['gaming','burger']}]){
    const [eco,balanced,discovery]=variants(family,demoZones,[campaign],ranking)
    assert.equal(eco.total,100)
    assert.equal(sponsored(eco),undefined)
    assert.equal(sponsored(balanced).pin,'bunzo')
    assert.equal(sponsored(discovery).pin,'crispo')
  }
})

test('LUNO apare sponsorizat doar la ora potrivită, cu o campanie activă pentru grup și gusturi',()=>{
  const [eco,balanced]=variants(example)
  assert.ok(eco.stops.some(s=>s.station==='pizza' && !s.sponsorship))
  assert.equal(sponsored(balanced).sponsorship.campaignId,'c1')
  for(const change of [{company:['family']},{slots:['night']},{status:'paused'},{foods:['seafood']}]){
    assert.ok(variants(example,demoZones,[{...campaign,...change}]).every(p=>!sponsored(p)?.sponsorship.campaignId))
  }
})

test('Fără masă, fără timp sau fără locuri eligibile nu se injectează promovări',()=>{
  for(const input of [{...family,meal:false},{...family,end:'17:30'}]){
    assert.ok(variants(input).every(p=>!sponsored(p)))
  }
  const limited=demoZones.map(z=>z.id==='bunzo'?{...z,free:2}:z.id==='crispo'?{...z,open:false}:z)
  for(const p of variants(family,limited)){
    assert.equal(sponsored(p),undefined)
    assert.ok(p.stops.every(s=>!['bunzo','crispo'].includes(s.pin)))
  }
})

test('Schimbarea unui restaurant indisponibil nu mută sponsorizarea pe înlocuitor',()=>{
  const [,plan]=variants(family)
  const zones=demoZones.map(z=>z.id==='bunzo'?{...z,open:false}:z)
  const change=replacement(plan,0,family,zones)
  assert.ok(change.proposal)
  assert.equal(change.proposal.stops[change.index].sponsorship,undefined)
  assert.equal(sponsored(plan).pin,'bunzo')
})
