import { useEffect, useSyncExternalStore } from 'react'
import { activeDemo, example, identity, scopedKey, suffix } from '../demo/session'
import { readLegacy } from '../passport/legacy'
import { byStation } from './quests'
import { getProgress, sendAction } from '../passport/progress'
import type { Action, Progress } from '../passport/types'
import { readToday, readPreferences, priorities, visitGroup, localDay, exampleAnswers } from '../passport/experiences'
import { getVisit, visitPerson } from '../visit/profile'
import { currentPlan, isEvening } from '../planner/storage'
import { minutes } from '../planner/evening'
import type { Signal } from './venue'

const key = scopedKey('nibiru.quests.active.v1')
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
function sizeToday() {
  const visit=getVisit()
  return readToday(suffix,visit).size || visit?.size || activeDemo?.size ||
    example?.confirmedSize || currentPlan()?.evening?.input.size || currentPlan()?.answers?.size
}
const clock=new Intl.DateTimeFormat('ro-RO',{timeZone:'Europe/Bucharest',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
// Map the current passport to catalog IDs locally. Never send text answers or identifiers.
function favorites() {
  const {atractii,mancare}=readLegacy(suffix,activeDemo?.answers).answers
  const options:Record<string,string>={wheel:'Roata panoramică',museum:'Muzeul Planetelor',basket:'Baschet',
    sunset:'Zone foto',padel:'Padel',roller:'Patinaj pe role',gaming:'Gaming',zip:'Tiroliană',
    burger:'Burgeri',pizza:'Pizza',chicken:'Crispy chicken'}
  return Object.keys(options).filter(id=>atractii.includes(options[id])||mancare.includes(options[id]))
}
function signal(activation=false):Signal {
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
  // An unconfirmed group gets a single seat for this invitation only.
  return {visible:!document.hidden,available,minutes:gap,next,priorities:preferred,likes:favorites(),
    size:sizeToday() || state.progress?.offer?.size || 1,family:group==='Familie cu copii',budget:rest,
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
export function syncProgress(progress:Progress) {
  const enabled=!!progress.gate?.active && progress.gate.day===localDay()
  if(enabled!==state.enabled)store(key,enabled ? localDay() : '')
  update({enabled,zone:progress.gate?.zone??'',progress,error:'',...(!enabled && {paused:false})})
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
    const result=await sendAction({...action,signal:signal(activation)})
    if(id===generation)syncProgress(result)
    return result
  } catch(e) {
    if(action.action!=='activate' && /pornire/.test(String(e)))clear(e instanceof Error?e.message:String(e))
    throw e
  } finally {working=false}
}

function poll() {
  if (!state.enabled || document.hidden || pending || working || state.paused) return
  if(state.progress?.gate && state.progress.gate.day!==localDay()){clear();return}
  const id=generation
  pending=(async()=>{
    try {
      const result=await sendAction({action:'pulse',signal:signal()})
      if(id===generation && !document.hidden)syncProgress(result)
    } catch(e) {
      if(id!==generation || document.hidden)return
      const msg=e instanceof Error?e.message:'Verifică internetul.'
      if (/pornire/.test(msg)) clear(msg)
      else update({error:msg})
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
  const gps=!!activeDemo && window.location.hash.startsWith('#/map?gps=1')
  const offer=progress?.offer
  useEffect(()=>{
    if(!enabled || paused)return
    const visible=()=>{
      if(!document.hidden && !state.zone)poll()
    }
    const interval=setInterval(poll,20000)
    const due=progress?.gate?.crowdAt
    const early=gps && !offer && due && due>Date.now() ? setTimeout(poll,due-Date.now()+150) : undefined
    const start=setTimeout(visible,50)
    document.addEventListener('visibilitychange',visible)
    const timer=offer && setTimeout(()=>{
      if(state.progress?.offer?.key===offer.key) {
        update({progress:{...state.progress,offer:null}})
        void getProgress().then(syncProgress).catch(()=>{})
      }
    },Math.max(1,offer.expires-Date.now()+100))
    return ()=>{clearInterval(interval);clearTimeout(early);clearTimeout(start);clearTimeout(timer ?? undefined);document.removeEventListener('visibilitychange',visible)}
  },[enabled,paused,offer?.key,offer?.expires,gps,progress?.gate?.crowdAt])
  const active=enabled && !paused && !!zone && !!progress?.gate?.active
  return {active,offer:active?offer:null,unread:active && offer && !offer.accepted && read!==offer.key,
    point:offer && byStation(offer.station),progress}
}
