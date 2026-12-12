import { STATIONS, ZONES, byStation, byId } from '../src/adventures/quests.ts'
import type { Station } from '../src/adventures/quests.ts'
import type { Action, Occupancy, Offer, Progress, Series } from '../src/passport/types.ts'
import { codeFor, dayInRomania, Problem, type Context } from './db.ts'

export async function zones({ db, room, now }: Context): Promise<Occupancy[]> {
  const results = await db.batch<Record<string, number | string>>([
    db.prepare('SELECT zone,occupancy FROM quest_limits WHERE room=?').bind(room),
    db.prepare('SELECT zone FROM quest_closed WHERE room=?').bind(room),
    db.prepare(`SELECT zone,count(*) AS offered,sum(accepted) AS accepted,
      sum(CASE WHEN closed IS NULL AND expires>? THEN size ELSE 0 END) AS reserved
      FROM quest_offers WHERE room=? GROUP BY zone`).bind(now,room),
    db.prepare('SELECT zone,count(*) AS completed FROM quest_visits WHERE room=? AND simulated=0 GROUP BY zone').bind(room),
  ])
  return ZONES.map(z => {
    const [cap,closed,traffic,steps] = results.map(r => r.results.find(v => v.zone === z.id))
    const occupancy = Number(cap?.occupancy ?? z.occupancy)
    const free = closed ? 0 : Math.max(0, Math.floor(z.capacity * (100 - occupancy) / 100) - Number(traffic?.reserved ?? 0))
    return { ...z, open: !closed, occupancy, free, offered: Number(traffic?.offered ?? 0), accepted: Number(traffic?.accepted ?? 0), completed: Number(steps?.completed ?? 0) }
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
  const item = await db.prepare(`SELECT key,series AS id,station,expires,accepted,size FROM quest_offers
    WHERE visitor=? AND closed IS NULL AND expires>? LIMIT 1`).bind(hash,now).first<Offer>()
  return item ? { ...item,accepted: Boolean(item.accepted) } : null
}

type RequestOffer = Extract<Action,{action:'offer'}>
export function worldFor(point: Station) {
  if (point.quest==='taste') return 'food'
  if (point.quest==='beat'||point.id==='museum') return 'play'
  if (point.id==='show') return 'show'
  return null
}

export function recommend(p: Progress, request: RequestOffer, today: string, skipped: string[]) {
  const worlds = p.steps.filter(step => step.id==='worlds')
  const includeWorld = request.id==='worlds' || (!request.id && !request.station &&
    ['summer','secret','beat','taste'].every(id=>p.stamps.some(s=>s.id===id)))
  const dayOpen = !worlds.some(s => s.day===today) && worlds.length<3
  const size = request.size ?? 1
  const available = STATIONS.flatMap(point => {
    const area = p.zones.find(z=>z.id===point.zone)
    if (!area || area.free<size || (request.freeOnly && point.cost !== 'Gratuit')) return []
    if (request.station && point.id !== request.station) return []
    const world = worldFor(point)
    if (includeWorld || point.quest==='worlds') {
      if (!world || !dayOpen || worlds.some(s=>s.step===world)) return []
    } else if (p.steps.some(s=>s.id===point.quest && s.step===point.step) ||
      p.stamps.some(s=>s.id===point.quest)) return []
    if (request.id && !includeWorld && request.id!==point.quest) return []
    // Include people on the way. A declined invitation yields to other matches.
    const filled = 100 * (1-area.free/area.capacity)
    const family = request.interest==='family' && ['museum','planet','sunset','basket','neon'].includes(point.id)
    const score = filled + point.walk * 2 + (skipped.includes(point.id) ? 150 : 0)
      - (request.interest===point.quest || family ? 28 : 0)
      - (p.steps.some(s=>s.id===point.quest) ? 8 : 0)
    return [{point,score}]
  }).sort((a,b)=>a.score-b.score)
  return available[0]?.point
}

export async function reserve(c: Context, request: RequestOffer, progress: Progress) {
  const { db,hash,room,now } = c
  if (progress.offer) return 'Ai deja o invitație. Am reluat-o.'
  const size = request.size ?? 1
  if (!Number.isInteger(size) || size<1 || size>6 || (request.id && !byId(request.id)) ||
    (request.station && !byStation(request.station))) throw new Problem('Verifică opțiunile alese.')
  const skipped = await db.prepare(`SELECT station FROM quest_offers WHERE visitor=? AND room=?
    AND closed='released' AND created>? ORDER BY created DESC LIMIT 4`).bind(hash,room,now-300000).all<{station:string}>()
  const day = dayInRomania(now)
  const point = recommend(progress,request,day,skipped.results.map(r=>r.station))
  if (!point) {
    if (request.id==='worlds' && progress.steps.some(s=>s.id==='worlds'&&s.day===day)) throw new Problem('Ai deja o lume azi. Revino în altă zi pentru următoarea.')
    throw new Problem('Nicio destinație disponibilă pentru această alegere. Încearcă altă opțiune sau revino mai târziu.',409)
  }
  const zone = ZONES.find(z=>z.id===point.zone)!
  const id: Series = request.id ?? (progress.stamps.some(s=>s.id===point.quest) ? 'worlds' : point.quest)
  // Check capacity and reserve in a single statement, even for simultaneous visitors.
  const result = await db.prepare(`INSERT INTO quest_offers(key,visitor,room,zone,series,station,size,created,expires)
    SELECT ?,?,?,?,?,?,?,?,? WHERE NOT EXISTS (
      SELECT 1 FROM quest_offers WHERE visitor=? AND expires>? AND closed IS NULL)
    AND COALESCE((SELECT room FROM quest_guests WHERE visitor=?),'')=?
    AND NOT EXISTS (SELECT 1 FROM quest_closed WHERE room=? AND zone=?)
    AND (SELECT coalesce(sum(size),0) FROM quest_offers WHERE room=? AND zone=? AND expires>? AND closed IS NULL)+?
      <= CAST(?*(100-COALESCE((SELECT occupancy FROM quest_limits WHERE room=? AND zone=?),?))/100 AS INTEGER)`)
    .bind(crypto.randomUUID(),hash,room,zone.id,id,point.id,size,now,now+120000,
      hash,now,hash,room,room,zone.id,room,zone.id,now,size,zone.capacity,room,zone.id,zone.occupancy).run()
  if (!result.meta.changes && !await offerFor(c)) throw new Problem('Locurile s-au ocupat. Cere o recomandare nouă.',409)
  return 'Locuri rezervate pentru două minute.'
}

export async function decide(c: Context, accept: boolean, key?: string) {
  const { db,hash,now } = c
  const current = await offerFor(c)
  if (!current || (key && key!==current.key)) {
    if (!accept && !current) return 'Locurile au fost eliberate.'
    throw new Problem('Oferta a expirat sau s-a schimbat. Reîncarcă pagina.',409)
  }
  if (accept && current.accepted) return 'Misiunea este deja activă.'
  const sql = accept ? 'accepted=1,expires=?' : 'closed=?'
  const res = await db.prepare(`UPDATE quest_offers SET ${sql} WHERE key=? AND visitor=? AND closed IS NULL AND expires>?`)
    .bind(accept ? now+3600000 : 'released',current.key,hash,now).run()
  if (!res.meta.changes) throw new Problem('Oferta s-a încheiat. Cere alta.',409)
  return accept ? 'Misiune activă. Ai o oră pentru această oprire.' : 'Locuri eliberate. Păstrezi toate etapele validate.'
}
