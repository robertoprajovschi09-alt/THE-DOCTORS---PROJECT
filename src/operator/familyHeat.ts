import { ZONES } from '../adventures/quests.ts'
export type HeatSample = {
  status:'ACTIVE'|'UNCONFIGURED'|'STALE'|'WAITING'|'STOPPED'|'OFFLINE'
  at?:number; ttl?:number; zones?:{id:string;occupancy:number;open:boolean}[]
}

// Project only the two Secret Planet stops in the existing family example.
// Unlike visitor offers, these projections never reserve a seat in D1.
export function familyHeat(sample:HeatSample){
  const active=sample.status==='ACTIVE'
  const local=sample.status==='UNCONFIGURED'
  const readings=active?sample.zones:undefined
  const get=(id:string,fallback:number)=>readings?.find(z=>z.id===id)??{id,occupancy:fallback,open:local}
  const capacity=(id:string)=>ZONES.find(z=>z.id===id)!.capacity
  const source=get('south',95)
  const loads:Record<string,number>=Object.fromEntries(ZONES.map(z=>[z.id,get(z.id,z.occupancy).occupancy]))
  loads.south=source.occupancy
  const limit=source.open ? Math.max(0,Math.floor((source.occupancy-50)*capacity('south')/400)):0
  let proposed=0
  const stops=['museum','solia'].map((id,i)=>{
    const row=get(id,i===0?25:29)
    const before=row.occupancy
    const accepted=proposed<limit && row.open && (50-before)*capacity(id)>400
    if(accepted)proposed++
    const load=accepted?Math.round(before+400/capacity(id)):before
    loads[id]=load
    return {id,before,load,accepted,open:row.open,family:proposed}
  })
  return {source,stops,loads,proposed,limit,local,active}
}
