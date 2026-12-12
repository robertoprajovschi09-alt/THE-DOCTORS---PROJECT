import { useEffect, useSyncExternalStore } from 'react'
import { activeDemo, example, identity, scopedKey, suffix } from '../demo/session'
import { byStation } from './quests'
import { getProgress, sendAction } from '../passport/progress'
import type { Action, Progress } from '../passport/types'
import { readToday, readPreferences, priorities, visitGroup, localDay, exampleAnswers, saveToday } from '../passport/experiences'
import { getVisit, visitPerson } from '../visit/profile'
import { currentPlan, isEvening } from '../planner/storage'
import { minutes } from '../planner/evening'
import { locate, protectedAreas, type Fix, type Signal } from './venue'

const key = scopedKey('nibiru.quests.consent.v1')
const seen = scopedKey('nibiru.quests.read')
function read(name:string) { try {return (name===key?localStorage:sessionStorage).getItem(name)}catch{return null} }
function store(name:string,value:string) { try {(name===key?localStorage:sessionStorage).setItem(name,value)}catch{ /* Current page only */ } }
const listeners = new Set<()=>void>()
const subscribe=(fn:()=>void)=>{ listeners.add(fn); return ()=>{ listeners.delete(fn) } }
type State = { enabled:boolean; progress:Progress|null; zone:string; error:string; read:string; paused:boolean }
let state:State={enabled:read(key)===localDay(),progress:null,zone:'',error:'',read:read(seen)??'',paused:false}
const snapshot=()=>state
export const useQuests=()=>useSyncExternalStore(subscribe,snapshot)
function update(change:Partial<State>) {
  state={...state,...change}
  listeners.forEach(fn=>fn())
}
export function markRead(id:string) {
  store(seen,id)
  update({read:id})
}
export function pause(value:boolean){
  generation++
  if(value && state.progress?.offer && !state.progress.offer.accepted) {
    void sendAction({action:'release',offerId:state.progress.offer.key}).then(syncProgress).catch(()=>{})
  }
  update({paused:value,...(!value && {zone:''})})
}
let generation=0
let working=false
let pending:Promise<void>|undefined
let overrideSize=0
export function sizeToday() {
  const visit=getVisit()
  return readToday(suffix,visit).size || overrideSize || visit?.size || activeDemo?.size ||
    example?.confirmedSize || currentPlan()?.evening?.input.size || currentPlan()?.answers?.size
}
export function rememberSize(size:number) {
  overrideSize=size
  saveToday(suffix,getVisit(),{size})
}
export function gps() {
  return new Promise<Fix>((resolve,reject)=>{
    if (!navigator.geolocation || !window.isSecureContext) return reject(new Error('Deschide aplicația prin HTTPS și permite localizarea.'))
    navigator.geolocation.getCurrentPosition(p=>resolve({lat:p.coords.latitude,lon:p.coords.longitude,accuracy:p.coords.accuracy,at:p.timestamp}),
      e=>reject(new Error(e.code===1?'Localizarea este blocată. Permite accesul în setările browserului pentru a continua.':'Nu putem confirma poziția. Încearcă din nou lângă ecran.')),
      {enableHighAccuracy:true,maximumAge:0,timeout:12000})
  })
}

const clock=new Intl.DateTimeFormat('ro-RO',{timeZone:'Europe/Bucharest',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
function signal(fix:Fix,activation=false):Signal {
  const visit=getVisit(), today=readToday(suffix,visit)
  const prefs=readPreferences(suffix,identity?exampleAnswers[identity.id]:undefined)
  const group=today.group ?? visitGroup(visit) ?? prefs.group[0]
  const person=activeDemo ?? (visit && visitPerson(visit))
  const preferred=priorities(group,prefs.interests,person?.quests)
  const plan=currentPlan(visit)
  const now=minutes(clock.format(Date.now()))
  const route=window.location.hash.split('?')[0] || '#/'
  let available=!state.paused && (activation || ['#/','#/map','#/adventures','#/calendar','#/plan','#/profile'].includes(route))
  let gap=60, next:string|undefined
  if(isEvening(plan)) {
    const {input}=plan.evening
    if (input.from<=localDay() && input.to>=localDay()) {
      gap=minutes(input.end)-now
      if(now<minutes(input.start))available=false
      for(const stop of plan.plan.stops) {
        const d=minutes(stop.time)-now
        if(d<=0 && d+stop.duration>0)available=false
        if(d>0 && d<gap){gap=d;next=stop.pin}
      }
    }
  }
  const budget=plan?.plan?.limit
  const rest=typeof budget==='number' ? Math.max(0,budget-(plan?.plan.total??0)) : 0
  return {fix,visible:true,consent:true,available,minutes:gap,next,priorities:preferred,
    size:sizeToday()||0,family:group==='Familie cu copii',budget:rest,
    meal:!!plan?.evening?.input.meal || preferred.includes('taste')}
}

function clear(error='') {
  generation++
  store(key,'')
  update({enabled:false,zone:'',progress:null,error,paused:false})
}
export async function leave() {
  clear()
  await pending
  await sendAction({action:'stop'})
}
async function fresh(id:number) {
  const fix=await gps()
  if(document.hidden || id!==generation) throw new Error('Revino în aplicație pentru a continua.')
  const zone=locate(fix,Date.now())
  if(!zone)throw new Error('Nu îți putem confirma poziția în NIBIRU. Apropie-te de un ecran și activează localizarea precisă.')
  return {zone,fix}
}
export function syncProgress(progress:Progress) {
  if(!progress.gate?.active && state.enabled)clear()
  else update({progress})
}
export async function play(action: Action) {
  if(working)throw new Error('Se verifică misiunea…')
  working=true
  try {
    await pending
    if (action.action==='release' || action.action==='join' || action.action==='leave') {
      const r=await sendAction(action)
      syncProgress(r)
      return r
    }
    const activation=action.action==='activate'
    if(!activation && !state.enabled)throw new Error('Scanează mai întâi codul QR de pornire.')
    const id=++generation
    const {fix,zone}=await fresh(id)
    const details=signal(fix,activation)
    if(action.action==='accept' && !details.size && state.progress?.offer)details.size=state.progress.offer.size
    const result=await sendAction({...action,signal:details})
    if(id===generation) {
      store(key,localDay())
      update({enabled:true,zone,progress:result,error:''})
    }
    return result
  } catch(e) {
    if(action.action!=='activate' && /poziția|Localizarea|pornire/.test(String(e))){
      clear(String(e instanceof Error?e.message:e))
      await sendAction({action:'stop'}).catch(()=>{})
    }
    throw e
  } finally {working=false}
}

function poll() {
  if (!state.enabled || document.hidden || pending || working || state.paused) return
  if(state.progress?.gate && state.progress.gate.day!==localDay()){clear();return}
  const id=generation
  pending=(async()=>{
    try {
      const {zone,fix}=await fresh(id)
      const details=signal(fix)
      if(!details.size){ clear('Confirmă numărul de persoane pentru vizita de azi.');return }
      if(protectedAreas.includes(zone))details.available=false
      if(id!==generation || document.hidden)return
      const result=await sendAction({action:'pulse',signal:details})
      if(id===generation && !document.hidden) update({progress:result,zone,error:''})
    } catch(e) {
      if(id!==generation || document.hidden)return
      const msg=e instanceof Error?e.message:'Verifică localizarea.'
      if (/poziția|Localizarea|pornire|prezența/.test(msg)) {
        clear(msg)
        await sendAction({action:'stop'}).catch(()=>{})
      } else update({zone:'',error:msg})
    }
  })().finally(()=>{pending=undefined})
}

export function useQuestClock() {
  useEffect(()=>{
    const revoke=(e:StorageEvent)=>{
      if(e.key===key && e.newValue!==localDay() && state.enabled)clear()
    }
    window.addEventListener('storage',revoke)
    return ()=>window.removeEventListener('storage',revoke)
  },[])
  const {enabled,paused,progress,zone,read}=useQuests()
  const offer=progress?.offer
  useEffect(()=>{
    if(!enabled || paused)return
    let watcher:number|undefined
    const detach=()=>{
      if(watcher!==undefined)navigator.geolocation?.clearWatch(watcher)
      watcher=undefined
    }
    const visible=()=>{
      detach()
      if(document.hidden) {generation++;update({zone:''});return}
      if(!state.zone)poll()
      if(!navigator.geolocation?.watchPosition)return
      watcher=navigator.geolocation.watchPosition(pos=>{
        if(document.hidden || !state.enabled || state.paused)return
        const fix={lat:pos.coords.latitude,lon:pos.coords.longitude,accuracy:pos.coords.accuracy,at:pos.timestamp}
        if(locate(fix,Date.now())!==state.zone)poll()
      },err=>{
        if(err.code===1 && !document.hidden) {
          clear('Localizarea este blocată. Pentru Quests, permite accesul în browser.')
          void sendAction({action:'stop'}).catch(()=>{})
        }
      },{enableHighAccuracy:true,maximumAge:0,timeout:15000})
    }
    const interval=setInterval(poll,20000)
    const start=setTimeout(visible,50)
    document.addEventListener('visibilitychange',visible)
    const timer=offer && setTimeout(()=>{
      if(state.progress?.offer?.key===offer.key) {
        update({progress:{...state.progress,offer:null}})
        void getProgress().then(syncProgress).catch(()=>{})
      }
    },Math.max(1,offer.expires-Date.now()+100))
    return ()=>{detach();clearInterval(interval);clearTimeout(start);clearTimeout(timer ?? undefined);document.removeEventListener('visibilitychange',visible)}
  },[enabled,paused,offer?.key,offer?.expires])
  const active=enabled && !paused && !!zone && !protectedAreas.includes(zone) && !!progress?.gate?.active
  return {active,offer:active?offer:null,unread:active && offer && !offer.accepted && read!==offer.key,
    point:offer && byStation(offer.station),progress}
}
