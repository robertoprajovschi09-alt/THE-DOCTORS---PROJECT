import { coordinates } from '../src/adventures/venue.ts'
import { screenCodes } from '../worker/questGate.ts'
export function signal(zone='south',options={},at=Date.now()) {
  return {fix:{...coordinates(zone),at,accuracy:6},visible:true,consent:true,available:true,
    minutes:60,size:1,priorities:['secret','summer'],meal:false,family:false,budget:0,...options}
}
export async function activate(db,options={},zone='south',now=Date.now()) {
  const {codes}=await screenCodes(db,now)
  return {action:'activate',code:codes.find(z=>z.zone===zone).code,signal:signal(zone,options,now)}
}
