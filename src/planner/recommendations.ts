import { pickSponsored, type Campaign } from '../ads/adsData.ts'
import { itemById, minutes, toStop, type Item, type PlanInput } from './evening.ts'
import type { Itinerary, Visit } from './itineraries.ts'

// Standalone demo partners. Only LUNO has a merchant account in the Ads portal.
const partners = ['burger','chicken']
const company = {familie:'family',prieteni:'friends',cuplu:'couple',singur:'solo'}

function lunoAt(stop:Visit,input:PlanInput,campaigns:Campaign[],foods:string[]) {
  const at=minutes(stop.time)
  const slot=at>=22*60 && at<26*60?'night':at>=18*60 && at<22*60?'evening':null
  if(!slot)return null
  return pickSponsored(campaigns.filter(c=>c.slots.includes(slot) &&
    (!c.company.length || c.company.includes(company[input.group]))), foods)
}

// Use the same eligible menu as the planner. A paid placement can only occupy
// an existing meal slot, never a new stop or an activity picked by the visitor.
export function recommendMeals(plans:Itinerary[],pool:Item[],input:PlanInput,campaigns:Campaign[],foods:string[]) {
  if(!input.meal)return plans
  const used=new Set<string>()
  const routes=plans.map(p=>p.stops.map(s=>s.station).join(','))
  return plans.map((plan,k)=>{
    if(plan.variant==='Economic')return plan
    const index=plan.stops.findIndex(s=>itemById(s.station)?.kind==='street')
    if(index<0)return plan
    const meal=plan.stops[index]
    const luno=lunoAt(meal,input,campaigns,foods)
    const candidates=[...new Set([...(luno?['pizza']:[]),meal.station,...input.favorites,...partners])]
      .filter(id=>partners.includes(id) || id==='pizza' && luno)
      .sort((a,b)=>Number(used.has(a))-Number(used.has(b)))
    for(const id of candidates){
      const item=pool.find(it=>it.id===id && it.kind==='street' && it.duration===meal.duration)
      if(!item || plan.stops.some((s,i)=>i!==index && s.pin===item.pin))continue
      const stop=toStop(item,meal.time,input.size)
      const total=plan.total-meal.cost+stop.cost
      if(plan.limit!==null && total>plan.limit)continue
      const stops=plan.stops.with(index,stop)
      const route=stops.map(s=>s.station).join(',')
      if(routes.some((r,i)=>k!==i && r===route))continue
      routes[k]=route
      used.add(id)
      stop.sponsorship=id==='pizza' && luno
        ? {venue:'luno',campaignId:luno.campaign.id,title:luno.campaign.offer.title}
        : {venue:id==='burger'?'bunzo':'crispo'}
      return {...plan,stops,total}
    }
    return plan
  })
}
