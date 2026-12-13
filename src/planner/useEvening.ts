import { useEffect, useState, useMemo, useRef } from 'react'
import { ADS_DEMO, passportFoods } from '../ads/PlannerSponsored'
import { pickSponsored, track, useCampaigns } from '../ads/adsData'
import { recommendMeals } from './recommendations'
import { activeDemo, readAnswers } from '../demo/session'
import { usePassport } from '../passport/progress'
import { getVisit, visitPerson } from '../visit/profile'
import {
  available, demoZones, example, generatePlans, menu, parseSuggestions, validInput,
  type Interest, type PlanInput, type Suggestions,
} from './evening'
import { EMPTY } from './plan'
import { withGroup } from './visitPlan'
import { type SavedEvening } from './storage'
import type { Itinerary } from './itineraries'

const favorites: Record<string, string> = {
  Pizza:'pizza', 'Pizza & paste':'pizza', Burgeri:'burger', 'Crispy chicken':'chicken', Deserturi:'gelato',
  Baschet:'basket', Padel:'padel', 'Patinaj pe role':'roller', Tiroliană:'zip', Gaming:'gaming',
  'Jocuri VR':'gaming', 'Roata panoramică':'wheel', 'Muzeul Planetelor':'museum',
}
const interests: Record<string, Interest> = {
  aventura:'sport', relaxare:'relaxare', mancare:'gastronomie', distractie:'explorare',
}
export function initialInput(): PlanInput {
  const v = getVisit()
  const profile = activeDemo ? readAnswers(activeDemo) : visitPerson(v ?? {
    group:example.group, size:example.size, interests:[], when:'decid', from:null, to:null,
  }).answers
  const prefs = [...new Set(v?.interests.map(i => interests[i]).filter(Boolean))]
  const input = {
    ...example, group:v?.group ?? activeDemo?.kind ?? example.group,
    size:v?.size ?? activeDemo?.size ?? example.size,
    from:v?.from ?? activeDemo?.planner.from ?? example.from,
    to:v?.to ?? activeDemo?.planner.to ?? example.to,
    interests:prefs.length ? prefs : example.interests,
    favorites:[...new Set([...profile.mancare, ...profile.atractii].map(k=>favorites[k]).filter(Boolean))].slice(0,12),
  }
  return validInput(input) ? input : example
}

export type Source = 'ai' | 'local'
export function selectPlan(plan:Itinerary, input:PlanInput, source:Source): SavedEvening {
  const answers = withGroup({
    ...EMPTY, from:input.from, to:input.to, time:['d'], other:{time:input.start+'–'+input.end},
    avoid:input.avoidCrowds ? ['a'] : [],
  }, input.group, input.size)
  return {answers, plan, variant:plan.variant, evening:{input, source, index:0}}
}

export function useAvailability() {
  const {progress, error, refresh, apply} = usePassport()
  useEffect(() => {
    if (!progress?.room) return
    const handle = window.setInterval(refresh, 6000)
    return () => window.clearInterval(handle)
  }, [progress?.room,refresh])
  return { zones:progress?.zones ?? demoZones, error, apply, room:progress?.room }
}

// Never reuse suggestions for a different group, product list or time window.
type Reply = {key:string; suggestions:Suggestions | null}
const cache = new Map<string, Suggestions>()
export function useVariants(input:PlanInput, zones:typeof demoZones, enabled:boolean) {
  const eligible = JSON.stringify(available(input,zones).map(i=>i.id))
  const pool = useMemo(()=>{
    const ids:string[] = JSON.parse(eligible)
    return menu.filter(i=>ids.includes(i.id))
  },[eligible])
  const feasible = input.meal ? pool.some(i=>i.kind==='street') : !!pool.length
  const key = JSON.stringify({input, eligible:pool.map(i=>i.id)})
  const [reply, setReply] = useState<Reply>()
  const [attempt, retry] = useState(0)
  const cached = cache.get(key)
  const ranking = cached ?? (reply?.key === key ? reply.suggestions : undefined)
  const pending = enabled && feasible && ranking === undefined
  useEffect(() => {
    if (!pending) return
    let disposed = false
    const request = new AbortController()
    const timeout = window.setTimeout(()=>request.abort(), 9500)
    const debounce = window.setTimeout(async () => {
      let suggestions:Suggestions | null = null
      try {
        const response = await fetch('/api/plan', {
          method:'POST', headers:{'Content-Type':'application/json'}, body:key, signal:request.signal,
        })
        if (response.ok) suggestions = parseSuggestions((await response.json()).suggestions,pool)
      } catch { /* The same catalog and capacity checks also work locally. */ }
      if (disposed) return
      if (suggestions) {
        if (cache.size >= 12) cache.delete(cache.keys().next().value!)
        cache.set(key,suggestions)
      }
      setReply({key,suggestions})
    }, 240)
    return () => {
      disposed = true
      window.clearTimeout(timeout)
      window.clearTimeout(debounce)
      request.abort()
    }
    // key represents the full input and eligible IDs. Room polls alone must not trigger AI.
  }, [key,pending,attempt,pool])
  const source:Source = ranking ? 'ai' : 'local'
  const campaigns=useCampaigns()
  const [demo]=useState(()=>{try{return sessionStorage.getItem(ADS_DEMO)==='1'}catch{return false}})
  const foods=passportFoods()
  const audience=foods.length ? foods : demo ? ['pizza'] : []
  const reported=useRef(new Set<string>())
  function report(plan:Itinerary,event:'impressions'|'plans'){
    const id=plan.stops.find(s=>s.sponsorship)?.sponsorship?.campaignId
    if(!id)return
    const token=[id,plan.variant,event].join('/')
    const pick=pickSponsored(campaigns.filter(c=>c.id===id),audience)
    if(!pick || reported.current.has(token))return
    reported.current.add(token)
    track(id,event,pick.matched)
  }
  const plans=enabled && !pending ? recommendMeals(generatePlans(input,pool,ranking ?? undefined),pool,input,campaigns,audience) : []
  return {
    plans, source, pending, demo, report,
    canRetry:feasible && ranking === null,
    retry:()=>{ setReply(undefined); retry(n=>n+1) },
    useLocal:()=>setReply({key, suggestions:null}),
  }
}
