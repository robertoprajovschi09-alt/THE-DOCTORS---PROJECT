import type { DispatchEnv } from './dispatch.ts'
import { demoScope, personFor, passportExample } from '../src/demo/people.ts'
import { coinsFor, levelOf, QUEST_XP, type QuestId } from '../src/passport/rules.ts'
import type { Action, Progress } from '../src/passport/types.ts'
import { ensureTables, Problem, type Context } from './db.ts'
import { offerFor, operator, zones, switchRoom, reserve, decide } from './zones.ts'
import { readyForOffers } from './heat.ts'
import { activate, daily, demoMove, nextTime, observe, presence, stop } from './questGate.ts'
import { dayInRomania } from './db.ts'
import { verifyProof } from './proof.ts'
import { scan, welcome, visitsFor } from './visits.ts'
import { purchasesFor, shopAction, spentCoins, ShopError } from './shop.ts'

const sessionName = 'doctors_passport'
const sessionPattern = /(?:^|;\s*)doctors_passport=([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})(?:;|$)/
type ClaimRow = { id: QuestId; xp: number; coins: number; earnedAt: string }
async function passportHash(id: string) {
  const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id))
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}

async function parseBody(request: Request) {
  const type = request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()
  if (type !== 'application/json' || !request.body) throw new Problem('Format invalid.')
  const reader = request.body.getReader()
  const photo=request.headers.get('X-Quest-Photo')==='1' && new URL(request.url).pathname==='/api/action'
  const bytes = new Uint8Array(photo ? 802048 : 2048)
  let size = 0
  while (true) {
    const {value,done} = await reader.read()
    if (done) break
    if (size+value.length>bytes.length) {
      await reader.cancel()
      throw new Problem('Cererea este prea mare.',413)
    }
    bytes.set(value,size)
    size+=value.length
  }
  let body
  try {
    body = JSON.parse(new TextDecoder().decode(bytes.subarray(0,size)))
  } catch { /* malformed input */ }
  if(size>2048 && (body?.action!=='proof'||body.kind!=='photo'))throw new Problem('Cererea este prea mare.',413)
  if(typeof body?.action==='string')return body as Record<string,unknown>
  throw new Problem('Cerere invalidă.')
}

export async function snapshot(c: Context): Promise<Progress> {
  const {db,hash} = c
  const [claims,visits,occupancy,offer,purchases,session,day] = await Promise.all([
    db.prepare(`SELECT quest_id AS id,xp,coins,earned_at AS earnedAt FROM quest_claims
      WHERE passport_hash=? ORDER BY earned_at,rowid`).bind(hash).all<ClaimRow>(),
    visitsFor(c),zones(c),offerFor(c),purchasesFor(db,hash),presence(c),daily(c),
  ])
  const rows = claims.results.filter(row => Object.hasOwn(QUEST_XP,row.id))
  // Only the server preset can seed a demo balance. No stamps or visits are invented.
  const initial = c.account?.xp ?? c.demo?.xp ?? 0
  const xp = rows.reduce((acc,row)=>acc+row.xp,initial)
  const coins = rows.reduce((acc,row)=>acc+row.coins,c.account?.coins ?? c.demo?.coins ?? coinsFor(initial))-spentCoins(purchases)
  const earnedAt = rows.find(row=>row.id==='promenada')?.earnedAt ?? null
  const today=dayInRomania(c.now)
  const active=session?.day===today
  const nextRequest=await nextTime(c,day.last,active?session.rest:0)
  return { gate:{active,total:day.total,day:today,zone:active ? session.zone : undefined,
    ...(c.rehearsal && !c.room && {scenario:true}),
    ...(active && session.hot===1 && {crowdAt:session.since+15000}),
    ...(active && nextRequest>c.now && {nextRequest})},xp,coins,level:levelOf(xp),completed:!!earnedAt,earnedAt,
    stamps: rows.map(({id,earnedAt})=>({id,earnedAt})), ...visits, offer:active ? offer : null, purchases, room:c.room || null,
    zones:occupancy.map(({id,name,occupancy,capacity,free,open,reserved})=>({id,name,occupancy,capacity,free,open,reserved})) }
}

async function act(c: Context, a: Action, dispatch?: DispatchEnv) {
  let message: string
  switch (a.action) {
    case 'demoMove': case 'activate': case 'pulse': case 'request': {
      if (a.signal?.visible!==true) throw new Problem('Revino în aplicație pentru a continua.',403)
      if(a.action==='activate') {
        await activate(c,a.code,a.signal)
        await welcome(c)
        message='Locația demo a fost setată în NIBIRU.'
        break
      }
      if(a.action==='demoMove')await demoMove(c,a.zone,a.skipRest===true)
      const progress=await snapshot(c)
      if(!progress.gate?.active)throw new Problem('Scanează QR-ul de pornire de pe un ecran NIBIRU.',403)
      // No automatic first invitation, including after reload or in another tab.
      if(a.action!=='request' && !progress.gate.total)return {message:'',awarded:[]}
      const ready=await readyForOffers(c)
      const window=ready ? await observe(c,a.signal,progress,a.action==='request') : null
      message=window ? await reserve(c,window,progress,dispatch) : !ready ? 'Se actualizează locurile disponibile. Încearcă din nou.' :
        !a.signal.available || a.signal.minutes<=0 ? 'Programul tău este ocupat acum. Încearcă în următoarea pauză.' :
        a.action==='request' ? 'Nu avem o oprire potrivită acum. Încearcă din nou mai târziu.' : ''
      break
    }
    case 'stop': await stop(c); message='Quests oprite.'; break
    case 'proof': message=await verifyProof(c,a,dispatch); break
    case 'offer': throw new Problem('Cere o misiune din Quests.')
    case 'accept': case 'release':
      if(a.action==='accept' && !await readyForOffers(c)) throw new Problem('Așteptăm disponibilitatea actualizată.',409)
      message = await decide(c,a.action==='accept',a.offerId,a.signal); break
    case 'leave': await switchRoom(c,''); message = 'Ai ieșit din sesiune.'; break
    case 'join': {
      if (typeof a.room!=='string'|| !/^[a-z0-9]{6}$/i.test(a.room)) throw new Problem('Verifică linkul sesiunii.')
      await switchRoom(c,a.room.toUpperCase())
      message = 'Ești în sesiunea ' + c.room + '.'
      break
    }
    case 'simulate': throw new Problem('Folosește ecranele din NIBIRU.')
    case 'scan': {
      if (typeof a.code!=='string'||a.code.length>128) throw new Problem('Cod invalid.')
      return scan(c,a.code,a.signal,a.offerId)
    }
    case 'buy': case 'redeem': {
      try { message = await shopAction(c.db,c.hash,a.action,a.id,c.demo ?? c.account) }
      catch (e) {
        if (e instanceof ShopError) throw new Problem(e.message)
        throw e
      }
      break
    }
    default: throw new Problem('Acțiune necunoscută.')
  }
  return { message, awarded: [] }
}

export async function passportApi(request: Request, db: D1Database, route: string, feed=false, dispatch?:DispatchEnv) {
  const headers = new Headers({ 'Cache-Control':'private, no-store', Vary:'Cookie, X-Nibiru-Demo, X-Nibiru-Guest' })
  const fail = (status:number,error:string)=>Response.json({ok:false,error},{status,headers})
  const ok = (data:unknown)=>Response.json({ok:true,data},{headers})
  const method = route==='/api/passport' ? 'GET' : route==='/api/operator' ? 'GET, POST' : 'POST'
  if (!method.split(', ').includes(request.method)) {
    headers.set('Allow',method)
    return fail(405,'Metodă neacceptată.')
  }
  const cookie = request.headers.get('Cookie')?.match(sessionPattern)?.[1]
  if (request.method==='POST') {
    const site = request.headers.get('Sec-Fetch-Site'), origin = request.headers.get('Origin')
    if ((site && site!=='same-origin') || (!site && origin && origin!==new URL(request.url).origin)) return fail(403,'Origine neacceptată.')
    if (!cookie) return fail(401,'Redeschide pașaportul în același browser cu modulele cookie activate.')
  }
  const session = cookie ?? crypto.randomUUID()
  if (!cookie) {
    const url = new URL(request.url)
    const local = url.protocol==='http:' && ['localhost','127.0.0.1'].includes(url.hostname)
    headers.set('Set-Cookie',`${sessionName}=${session}; Path=/api; Max-Age=2592000; HttpOnly; SameSite=Lax${local ? '' : '; Secure'}`)
  }
  try {
    const selected = route === '/api/operator' ? null : request.headers.get('X-Nibiru-Demo')
    const demo = personFor(selected)
    const account = passportExample(selected) ?? undefined
    if (selected !== null && !demo && !account) return fail(400, 'Profil demo necunoscut.')
    const guest = route !== '/api/operator' && !selected && request.headers.get('X-Nibiru-Guest')
    if (guest && !/^[a-f0-9-]{36}$/.test(guest)) return fail(400, 'Sesiune invalidă.')
    const scope = selected ? ':demo:' + demoScope(selected) : guest ? ':guest:' + guest : ''
    const hash = await passportHash(session + scope)
    await ensureTables(db)
    const room = await db.prepare('SELECT room FROM quest_guests WHERE visitor=?').bind(hash).first<string>('room') ?? ''
    // The public rehearsal uses the Operator's opening frame, never the isolated Heat Sync example.
    // Joined rooms and a configured pilot feed retain their own occupancy and capacity.
    const rehearsal=!feed && !!dispatch?.QUEST_DEMO_HEAT_TOKEN
    const context: Context = { db,hash,room,feed,rehearsal,now:Date.now(),account,demo:demo ?? undefined }
    if (route==='/api/operator') return ok(await operator(context, request.method==='POST' ? await parseBody(request) : undefined))
    if (route==='/api/passport') return ok(await snapshot(context))
    if (route==='/api/quests/promenada/claim') {
      throw new Problem('Scanează QR-ul de activare de pe ecranul din NIBIRU.')
    }
    const result = await act(context,await parseBody(request) as Action,dispatch)
    return ok({ ...await snapshot(context), ...result })
  } catch (error) {
    if (error instanceof Problem) return fail(error.status,error.message)
    return fail(503,'Nu am putut verifica progresul. Încearcă din nou.')
  }
}
