import { byStation, ZONES, type Station } from '../src/adventures/quests.ts'
import { PEOPLE } from '../src/demo/people.ts'
import { counts, matchedInterest, origins, profileStops, walk, type DispatchPick } from '../src/operator/crowd/model.ts'

export type DispatchEnv = {
  N8N_URL?:string
  QUEST_DISPATCH_KEY?:string
  QUEST_DEMO_HEAT_TOKEN?:string
  DISPATCH_LIMIT?:RateLimit
  AI?:Ai
}
export type DispatchGroup = {
  key:string; from:string; kind:string; size:number; priorities:string[]; likes:string[]
  eligible:true; candidates:{id:string;etaSec:number}[]
}
export type DispatchZone = {id:string;occupancy:number;capacity:number;reserved:number;outbound:number;open:boolean}
type Decision = {action:'PROPOSE';pick:DispatchPick} | {action:'WAIT'|'EXCLUDE'}
type Packet = {version:1;requestId:string;at:number;enabled:true;zones:DispatchZone[];groups:DispatchGroup[]}
export function batch(zones:DispatchZone[],groups:DispatchGroup[],at:number):Packet {
  return {version:1,requestId:crypto.randomUUID(),at,enabled:true,zones,groups}
}

export function demoPacket(){
  const zones=ZONES.map(({id})=>({id,occupancy:id==='stage'?100:counts[id]/10,
    capacity:id==='stage'?4000:1000,open:id!=='stage',reserved:0,outbound:0}))
  const groups=PEOPLE.map((person,i):DispatchGroup=>{
    const from=origins[i]
    const options=profileStops.map(id=>byStation(id)!)
    return {key:'g'+(i+1),from,kind:person.kind,size:person.size,priorities:person.quests,
      likes:options.filter(s=>matchedInterest(person,s)).map(s=>s.id),eligible:true,
      candidates:options.map(s=>({id:s.id,etaSec:walk(from,s.zone,counts).arrival}))}
  })
  return batch(zones,groups,Date.now())
}

function validate(request:Packet,raw:unknown):Decision[]|null {
  const b=raw as Record<string,unknown>
  if(!b || b.ok!==true || b.version!==1 || b.status!=='RANKED' || b.requestId!==request.requestId ||
    b.heatAt!==request.at || b.sent!==false || b.reserved!==false ||
    !Array.isArray(b.decisions) || b.decisions.length!==request.groups.length)return null
  const rows=b.decisions
  const result:Decision[]=[]
  for(const g of request.groups){
    const row=rows.find(d=>d?.key===g.key)
    if(!row || row.from!==g.from || row.size!==g.size)return null
    if(row.action==='WAIT'||row.action==='EXCLUDE'){result.push({action:row.action});continue}
    const st=byStation(row.stationId)
    if(row.action!=='PROPOSE'||!st||row.zoneId!==st.zone||row.questId!==st.quest||
      !g.candidates.some(c=>c.id===st.id)||!['ai','local'].includes(row.source)||
      (row.source==='ai'&&b.modelStatus!=='VALIDATED'))return null
    result.push({action:'PROPOSE',pick:{stationId:st.id,source:row.source==='ai'?'n8n-ai':'n8n-local'}})
  }
  return result
}
export async function askDispatcher(env:DispatchEnv,request:Packet):Promise<Decision[]|null> {
  const {N8N_URL,QUEST_DISPATCH_KEY}=env
  if(!N8N_URL||!QUEST_DISPATCH_KEY||request.at<=Date.now()-60000)return null
  try {
    const url=new URL('/webhook/nibiru/d1/quest-dispatch',N8N_URL)
    if(url.protocol!=='https:')return null
    // Workers rejects redirect:'error' under our compatibility settings.
    // Never forward the key to a redirect target. The ok check rejects 3xx.
    const response=await fetch(url.toString(),{
      method:'POST',redirect:'manual',headers:{'Content-Type':'application/json','X-Dispatch-Key':QUEST_DISPATCH_KEY},
      body:JSON.stringify(request),signal:AbortSignal.timeout(5000),
    })
    if(!response.ok)return null
    return validate(request,await response.json())
  }catch{return null}
}

// Only the three fixed, synthetic profiles may reach this public demo path.
// Worker and n8n receive no client-supplied prompt, QR, session, or location.
async function rankDemo(ai:Ai,packet:Packet):Promise<DispatchPick[]|null>{
  const input=packet.groups.map(g=>({
    kind:g.kind,priorities:g.priorities,options:g.candidates.map(c=>{
      const s=byStation(c.id) as Station
      return {id:s.id,activity:s.name,quest:s.quest,likes:g.likes.includes(s.id),
        seconds:c.etaSec,occupancy:counts[s.zone]/10}
    }),
  }))
  const output=await ai.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast',{
    messages:[
      {role:'system',content:'For each group in order pick one distinct station id from its options. Favor liked activities in the highest priority quest, then faster walks and less crowding. Return JSON {"ids":[...]} only.'},
      {role:'user',content:JSON.stringify(input)},
    ],temperature:0.1,max_tokens:90,
    response_format:{type:'json_schema',json_schema:{type:'object',properties:{ids:{type:'array',minItems:3,maxItems:3,items:{type:'string',enum:profileStops}}},required:['ids']}},
  },{signal:AbortSignal.timeout(4500)})
  const raw=output && typeof output==='object' && 'response' in output ? output.response : output
  const ids=(typeof raw==='string'?JSON.parse(raw):raw)?.ids
  if(!Array.isArray(ids)||ids.length!==3||!ids.every(id=>profileStops.includes(id))||new Set(ids).size!==3)return null
  return ids.map(stationId=>({stationId,source:'workers-ai'}))
}

export async function demoDispatch(request:Request,env:DispatchEnv) {
  const reply=(data:object,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
  if(request.method!=='POST')return reply({ok:false},405)
  if(request.headers.get('Content-Type')!=='application/json' || request.headers.get('Sec-Fetch-Site')==='cross-site')return reply({ok:false},403)
  const packet=demoPacket()
  const local=(reason:string)=>reply({ok:true,source:'local',reason,picks:[]})
  try{
    if(!(await env.DISPATCH_LIMIT?.limit({key:'operator-demo'}))?.success)return local('LIMIT')
    const decisions=await askDispatcher(env,packet)
    if(decisions){
      const picks=decisions.flatMap(d=>d.action==='PROPOSE'?[d.pick]:[])
      if(picks.length!==3)return reply({ok:true,source:'n8n',hold:true,picks:[]})
      return reply({ok:true,source:'n8n',picks})
    }
    const picks=env.AI && await rankDemo(env.AI,packet)
    if(picks)return reply({ok:true,source:'workers-ai',picks})
  }catch{return local('UNAVAILABLE')}
  return local('UNAVAILABLE')
}
