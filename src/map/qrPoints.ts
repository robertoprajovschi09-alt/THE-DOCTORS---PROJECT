import { STATIONS } from '../adventures/quests.ts'
import { screens } from '../adventures/venue.ts'

// Only the rotating activation screens and the actual quest catalog belong
// on the visitor map. Operator rehearsal codes belong to a different scanner.
export type QrKind='start'|'quest'
const stops=new Set(STATIONS.map(st=>st.zone))
export const qrName={start:'QR de pornire',quest:'QR de quest'}
export const qrColor={start:'#9cddff',quest:'#ff93ca'}
export const hasQr=(id:string,kind:QrKind)=>kind==='start'?screens.includes(id):stops.has(id)
export function qrKind(id:string,filter?:QrKind,target?:string):QrKind|undefined {
  if(filter)return hasQr(id,filter)?filter:undefined
  if(target===id && stops.has(id))return 'quest'
  if(screens.includes(id))return 'start'
  return stops.has(id)?'quest':undefined
}
export function qrKeywords(id:string){
  return (screens.includes(id)?' qr start initiere activare pornire ecran':'')+
    (stops.has(id)?' qr quest validare finalizare scanare':'')
}
