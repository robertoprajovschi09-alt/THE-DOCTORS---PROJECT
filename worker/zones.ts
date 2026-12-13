import { askDispatcher, batch, type DispatchEnv, type DispatchGroup } from './dispatch.ts'
import { ZONES, byStation, byId, STATIONS, type Station } from '../src/adventures/quests.ts'
import { baselineFree, recommend } from '../src/adventures/traffic.ts'
import { check, type Window } from './questGate.ts'
import { protectedAreas, type Signal } from '../src/adventures/venue.ts'
import { counts, matchedInterest, walk } from '../src/operator/crowd/model.ts'
import { walkingPath } from '../src/map/walk.ts'
import type { Occupancy, Offer, Progress, Selection, Series } from '../src/passport/types.ts'
import { codeFor, dayInRomania, Problem, type Context } from './db.ts'

export { recommend, worldFor } from '../src/adventures/traffic.ts'

function baseline(c:Context) {
  if(!c.rehearsal || c.room)return ZONES
  return ZONES.map(z=>({...z,capacity:z.id==='stage'?4000:1000,occupancy:z.id==='stage'?100:counts[z.id]/10}))
}

export async function zones(c:Context): Promise<Occupancy[]> {
  const {db,room,now}=c
  const results = await db.batch<Record<string, number | string>>([
    db.prepare('SELECT zone,occupancy FROM quest_limits WHERE room=?').bind(room),
    db.prepare('SELECT zone FROM quest_closed WHERE room=?').bind(room),
    db.prepare(`SELECT zone,count(*) AS offered,sum(accepted) AS accepted,
      sum(CASE WHEN closed IS NULL AND expires>? THEN size ELSE 0 END) AS reserved
      FROM quest_offers WHERE room=? GROUP BY zone`).bind(now,room),
    db.prepare('SELECT zone,count(*) AS completed FROM quest_visits WHERE room=? AND simulated=0 GROUP BY zone').bind(room),
  ])
  return baseline(c).map(z => {
    const [cap,closed,traffic,steps] = results.map(r => r.results.find(v => v.zone === z.id))
    const occupancy = Number(cap?.occupancy ?? z.occupancy)
    const reserved = Number(traffic?.reserved ?? 0)
    const free = closed ? 0 : Math.max(0, baselineFree({ capacity: z.capacity, occupancy }) - reserved)
    return { ...z, open: !closed, occupancy, reserved, free, offered: Number(traffic?.offered ?? 0), accepted: Number(traffic?.accepted ?? 0), completed: Number(steps?.completed ?? 0) }
  })
}

export async function operator(c: Context, body?: Record<string,unknown>) {
  const { db,hash,now } = c
  let row = await db.prepare('SELECT code FROM quest_rooms WHERE host=?').bind(hash).first<{ code:string }>()
  if (!row) {
    await db.prepare('INSERT OR IGNORE INTO quest_rooms(host,code) VALUES (?,?)').bind(hash,codeFor(6)).run()
    row = await db.prepare('SELECT code FROM quest_rooms WHERE host=?').bind(hash).first<{ code:string }>()
    if (!row) throw new Problem('Reîncearcă deschiderea sesiunii demo.',409)
  }
  const room = row.code
  if (body?.action === 'issue') {
    const point = typeof body.station === 'string' && byStation(body.station)
    if (!point || point.code) throw new Problem('Alege activitatea sau produsul de confirmat.')
    const code = codeFor(10), expires = now + 600000
    const [,insert] = await db.batch([
      db.prepare('DELETE FROM quest_codes WHERE expires<=?').bind(now),
      db.prepare(`INSERT INTO quest_codes(code,host,station,expires)
        SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM quest_codes WHERE host=?)<120`).bind(code,hash,point.id,expires,hash),
    ])
    if (!insert.meta.changes) throw new Problem('Prea multe coduri active. Încearcă din nou în câteva minute.',429)
    return { code,expires }
  }
  if (body?.action==='opening') {
    const { zone,open } = body
    if (typeof zone!=='string' || typeof open!=='boolean' || !ZONES.some(z=>z.id===zone)) throw new Problem('Verifică zona și programul.')
    if (open) await db.prepare('DELETE FROM quest_closed WHERE room=? AND zone=?').bind(room,zone).run()
    else await db.batch([
      db.prepare('INSERT OR IGNORE INTO quest_closed(room,zone) VALUES(?,?)').bind(room,zone),
      db.prepare("UPDATE quest_offers SET closed='unavailable' WHERE room=? AND zone=? AND closed IS NULL").bind(room,zone),
    ])
  } else if (body) {
    const { zone,occupancy } = body
    if (body.action !== 'capacity' || typeof zone !== 'string' || !ZONES.some(z => z.id===zone)
        || typeof occupancy !== 'number' || !Number.isInteger(occupancy) || occupancy<0 || occupancy>100) throw new Problem('Zonă sau ocupare invalidă.')
    await db.prepare(`INSERT INTO quest_limits(room,zone,occupancy) VALUES (?,?,?)
      ON CONFLICT(room,zone) DO UPDATE SET occupancy=excluded.occupancy`).bind(room,zone,occupancy).run()
  }
  return { room, zones: await zones({ ...c, room }) }
}

export async function switchRoom(c: Context, room: string) {
  if (room && !await c.db.prepare('SELECT 1 FROM quest_rooms WHERE code=?').bind(room).first()) throw new Problem('Sesiunea nu există. Verifică linkul organizatorului.')
  if (room === c.room) return
  await c.db.batch([
    c.db.prepare("UPDATE quest_offers SET closed='released' WHERE visitor=? AND closed IS NULL").bind(c.hash),
    c.db.prepare('INSERT INTO quest_guests(visitor,room) VALUES (?,?) ON CONFLICT(visitor) DO UPDATE SET room=excluded.room').bind(c.hash,room),
  ])
  c.room = room
}

export async function offerFor({ db,hash,now }: Context): Promise<Offer|null> {
  const item = await db.prepare(`SELECT key,series AS id,station,expires,accepted,size,
    selection,origin_load AS originLoad,destination_load AS destinationLoad,matched,
    (SELECT COUNT(*) FROM quest_proofs WHERE offer_key=quest_offers.key) AS proofs FROM quest_offers LEFT JOIN quest_decisions ON offer_key=key
    WHERE visitor=? AND closed IS NULL AND expires>? LIMIT 1`).bind(hash,now).first<Offer>()
  return item ? { ...item,accepted:Boolean(item.accepted),matched:!!item.matched } : null
}

function suitable(st:Station, signal:Signal, from:string, size:number) {
  const price = st.cost==='Gratuit' ? 0 : parseInt(st.cost,10)
  if (st.zone===from || protectedAreas.includes(from) || !walkingPath(from,st.zone).length) return false
  if (st.quest==='taste' && !signal.meal || signal.family && ['zip','padel','gaming'].includes(st.id))return false
  if(st.id!=='show' && (!Number.isFinite(price) || price>0 &&
      (!Number.isFinite(signal.budget) || price*size>signal.budget)))return false
  if (st.id==='show' && signal.next!=='stage')return false
  const next=signal.next || from
  const walkBack=next===st.zone?0:walkingPath(st.zone,next).length? (next==='stage'?5:st.walk):Infinity
  const activity=st.quest==='taste'?25:st.quest==='beat'?30:6
  return signal.available===true && Number.isFinite(signal.minutes) && signal.minutes>=st.walk+activity+walkBack+10
}

// Hard eligibility precedes ranking. A visitor cannot supply a preferred stop.
export async function reserve(c:Context,w:Window,p:Progress,env?:DispatchEnv) {
  const {db,hash,room,now}=c
  const {source,signal}=w
  const {size,priorities}=signal
  const origin=p.zones.find(z=>z.id===source)
  if(!origin?.open || protectedAreas.includes(source))return 'Nu trimitem invitații în această zonă.'
  if (!Number.isInteger(size) || size<1 || size>6 || !Array.isArray(priorities) ||
    priorities.length>3 || priorities.some(id=>typeof id!=='string' || !byId(id))) throw new Problem('Verifică datele grupului.')
  const skipped=await db.prepare(`SELECT station FROM quest_offers WHERE visitor=? AND closed='released'
    AND created>? ORDER BY created DESC LIMIT 4`).bind(hash,now-3600000).all<{station:string}>()
  const day=dayInRomania(now)
  const zones=p.zones.filter(z=>z.open && z.id!==source &&
    z.occupancy*z.capacity+100*((z.reserved??0)+size)<50*z.capacity)
  const eligible=new Set(STATIONS.filter(st=>suitable(st,signal,source,size)).map(st=>st.id))
  let ranked:Station|undefined
  let selection:Selection='local'
  let heatRevision:string|null=null
  let checkedAt=now
  const liked=(st:Station)=>Array.isArray(signal.likes) ? signal.likes.includes(st.id) :
    !!c.demo && !!matchedInterest(c.demo,st)
  const base=baseline(c)
  const baseLoad=(id:string)=>base.find(z=>z.id===id)!.occupancy
  const sync=!!c.feed && !room
  const wait='n8n a amânat invitația. Încearcă din nou când se schimbă ocuparea.'
  if(env?.QUEST_DISPATCH_KEY && env.N8N_URL){
    const heat=sync ? await db.prepare('SELECT revision,observed FROM quest_heat WHERE id=1 AND enabled=1 AND observed>?')
      .bind(now-60000).first<{revision:string;observed:number}>() : null
    if(sync && !heat)return ''
    heatRevision=heat?.revision??null
    // Filter in the Worker. Only known IDs, availability and a synthetic group key leave the site.
    const choices=STATIONS.filter(st=>eligible.has(st.id)&&st.zone!=='stage'&&
      !skipped.results.some(r=>r.station===st.id) &&
      recommend({...p,zones},{action:'offer',size,interest:'profile'},day,[],priorities,new Set([st.id])))
    if(choices.length){
      const outgoing=await db.prepare(`SELECT coalesce(sum(o.size),0) AS people FROM quest_offers o
        JOIN quest_presence p ON o.visitor=p.visitor WHERE o.room=? AND o.closed IS NULL AND o.expires>? AND p.zone=?`)
        .bind(room,now,source).first<number>('people')??0
      const loads=Object.fromEntries(p.zones.map(z=>[z.id,z.occupancy*10]))
      const group:DispatchGroup={key:'g1',from:source,size,eligible:true,priorities,
        kind:signal.family?'familie':size===1?'singur':size===2?'cuplu':'grup',
        likes:choices.filter(liked).map(st=>st.id),
        candidates:choices.map(st=>({id:st.id,etaSec:walk(source,st.zone,loads).arrival}))}
      const request=batch(p.zones.map(({id,capacity,occupancy,reserved,open})=>({
        id,capacity,occupancy,reserved:reserved??0,open:open && id!=='stage',outbound:id===source?outgoing:0,
      })),[group],heat?.observed??now)
      try{
        if((await env.DISPATCH_LIMIT?.limit({key:'quest-visitor'}))?.success){
          const advice=(await askDispatcher(env,request))?.[0]
          if(advice && advice.action!=='PROPOSE')return wait
          if(advice?.action==='PROPOSE'){
            ranked=choices.find(st=>st.id===advice.pick.stationId)
            if(ranked)selection=advice.pick.source==='n8n-ai'?'n8n-ai':'n8n-local'
          }
        }
      }catch{ /* A service outage leaves the same eligibility checks in place. */ }
    }
    checkedAt=Date.now()
    if((heat && heat.observed<=checkedAt-60000) || dayInRomania(checkedAt)!==day)return ''
  }
  while(zones.length) {
    const point=ranked??recommend({...p,zones},{action:'offer',size,interest:'profile'},day,skipped.results.map(r=>r.station),priorities,eligible)
    ranked=undefined
    if(!point) break
    const z=zones.find(z=>z.id===point.zone)!
    const id:Series=p.stamps.some(s=>s.id===point.quest)?'worlds':point.quest
    // Re-read both capacities, the exact day count, presence and the occupied seats
    // in the same statement. An identical request cannot consume a second slot.
    const key=crypto.randomUUID()
    const insert=db.prepare(`INSERT INTO quest_offers(key,visitor,room,zone,series,station,size,created,expires)
      SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9
      WHERE NOT EXISTS(SELECT 1 FROM quest_offers WHERE visitor=?2 AND closed IS NULL AND expires>?8)
      AND EXISTS(SELECT 1 FROM quest_presence WHERE visitor=?2 AND seen=?8 AND zone=?10 AND rest<=?8)
      AND (SELECT count(*) FROM quest_offers WHERE visitor=?2 AND created>=?11)=?12 AND ?12<5
      AND COALESCE((SELECT room FROM quest_guests WHERE visitor=?2),'')=?3
      AND NOT EXISTS(SELECT 1 FROM quest_closed WHERE room=?3 AND zone IN (?4,?10))
      AND (?17=0 OR EXISTS (SELECT 1 FROM quest_heat WHERE id=1 AND enabled=1 AND observed>?18-60000
        AND (?19 IS NULL OR revision=?19)))
      AND (?13<> 'crowd' OR COALESCE((SELECT occupancy FROM quest_limits WHERE room=?3 AND zone=?10),?14)>50)
      AND (?13<>'crowd' OR ?19 IS NULL OR 100*(?7+(SELECT coalesce(sum(o.size),0) FROM quest_offers o
        JOIN quest_presence p ON o.visitor=p.visitor WHERE o.room=?3 AND o.closed IS NULL AND o.expires>?18 AND p.zone=?10))
        <= ?20*(COALESCE((SELECT occupancy FROM quest_limits WHERE room=?3 AND zone=?10),?14)-50))
      AND 100*(?7+(SELECT coalesce(sum(size),0) FROM quest_offers WHERE room=?3 AND zone=?4
        AND expires>?8 AND closed IS NULL)) < ?15*(50-COALESCE((SELECT occupancy FROM quest_limits
        WHERE room=?3 AND zone=?4),?16))`)
      .bind(key,hash,room,z.id,id,point.id,size,now,now+120000,
        source,w.start,w.total,w.reason,baseLoad(source),z.capacity,baseLoad(z.id),Number(sync),
        checkedAt,heatRevision,origin.capacity)
    const [r]=await db.batch([insert,
      db.prepare(`INSERT INTO quest_decisions(offer_key,selection,origin_load,destination_load,matched)
        SELECT ?1,?2,?3,?4,?5 WHERE EXISTS(SELECT 1 FROM quest_offers WHERE key=?1)`)
        .bind(key,selection,origin.occupancy,z.occupancy,Number(liked(point)))])
    if(r.meta.changes)return 'Invitație nouă. Ai două minute să răspunzi.'
    selection='local'
    zones.splice(zones.indexOf(z),1)
  }
  return 'Te anunțăm când apare o misiune potrivită.'
}

export async function decide(c:Context,accept:boolean,key?:string,signal?:Signal) {
  const {db,hash,room,now}=c
  const current=await offerFor(c)
  if (!current || !key || current.key!==key) throw new Problem('Invitația s-a încheiat. Verifică din nou Quests.',409)
  if (!accept) {
    await db.batch([
      db.prepare("UPDATE quest_offers SET closed='released' WHERE key=? AND visitor=? AND closed IS NULL").bind(key,hash),
      db.prepare('UPDATE quest_presence SET rest=? WHERE visitor=?').bind(now+900000,hash),
    ])
    return 'Locuri eliberate. Păstrezi progresul.'
  }
  const {zone:source}=await check(c)
  if(signal?.visible!==true)throw new Problem('Revino în aplicație pentru a continua.',403)
  if(current.accepted)return 'Misiune activă.'
  const st=byStation(current.station)!
  const z=baseline(c).find(z=>z.id===st.zone)!
  if(signal.size!==current.size || !suitable(st,signal,source,current.size))throw new Problem('Oprirea nu se mai potrivește cu vizita ta.',409)
  const res=await db.prepare(`UPDATE quest_offers SET accepted=1,expires=?1 WHERE key=?2 AND visitor=?3 AND room=?4
    AND closed IS NULL AND accepted=0 AND expires>?5 AND EXISTS(SELECT 1 FROM quest_presence WHERE visitor=?3 AND day=?6)
    AND (?10=0 OR EXISTS (SELECT 1 FROM quest_heat WHERE id=1 AND enabled=1 AND observed>?5-60000))
    AND NOT EXISTS(SELECT 1 FROM quest_closed WHERE room=?4 AND zone=?7)
    AND (SELECT coalesce(sum(size),0)*100 FROM quest_offers WHERE room=?4 AND zone=?7 AND expires>?5 AND closed IS NULL)
      < ?8*(50-COALESCE((SELECT occupancy FROM quest_limits WHERE room=?4 AND zone=?7),?9))`)
    .bind(now+3600000,key,hash,room,now,dayInRomania(now),z.id,z.capacity,z.occupancy,Number(!!c.feed && !room)).run()
  if(!res.meta.changes) {
    await db.prepare("UPDATE quest_offers SET closed='unavailable' WHERE key=? AND accepted=0 AND closed IS NULL").bind(key).run()
    throw new Problem('Locurile s-au schimbat. Verificăm altă destinație.',409)
  }
  return 'Ai o oră pentru această oprire.'
}
