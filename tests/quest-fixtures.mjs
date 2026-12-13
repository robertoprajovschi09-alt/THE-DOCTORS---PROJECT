import { tasksFor } from '../src/adventures/challenge.ts'
import { screenCodes } from '../worker/questGate.ts'
export function signal(_zone='south',options={}) {
  return {visible:true,available:true,
    minutes:60,size:1,priorities:['secret','summer'],meal:false,family:false,budget:0,...options}
}
export async function activate(db,options={},zone='south',now=Date.now()) {
  const {codes}=await screenCodes(db,now)
  return {action:'activate',code:codes.find(z=>z.zone===zone).code,signal:signal(zone,options,now)}
}

// Seed already-checked steps for historical visits and reward concurrency tests.
export async function confirmed(db,key,point){
  for(const task of tasksFor(point)){
    await db.prepare('INSERT INTO quest_proofs(offer_key,kind) VALUES (?,?)').bind(key,task.kind).run()
  }
}
