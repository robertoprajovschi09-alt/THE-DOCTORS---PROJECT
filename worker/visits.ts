import { tasksFor } from '../src/adventures/challenge.ts'
import { check } from './questGate.ts'
import type { Signal } from '../src/adventures/venue.ts'
import { STATIONS, byStation, byId, demoFinishCode } from '../src/adventures/quests.ts'
import { QUEST_XP, coinsFor, type QuestId } from '../src/passport/rules.ts'
import type { Step } from '../src/passport/types.ts'
import { Problem, dayInRomania, type Context } from './db.ts'
import { offerFor, worldFor } from './zones.ts'

type Visit = Step & { world: string | null; simulated: number }
export async function visitsFor({db,hash}: Context) {
  const {results} = await db.prepare(`SELECT series AS id, step, station, earned_at AS earnedAt,
    day, world, simulated FROM quest_visits WHERE visitor=? ORDER BY earned_at,rowid`).bind(hash).all<Visit>()
  return { steps: deriveSteps(results), simulated: results.some(row=>row.simulated===1) }
}

// Each validated experience may advance both its quest and loyalty. Keep every
// eligible day, so a later visit can free up a prior day for another category.
export function deriveSteps(visits: Visit[]): Step[] {
  const main = new Map<string, Step>()
  const categories = new Map<string, Map<string, Step>>()
  for (const { id,step,station,day,earnedAt,world } of visits) {
    const key = id + '/' + step
    if (id!=='worlds' && !main.has(key)) main.set(key,{ id,step,station,day,earnedAt })
    if (!world) continue
    if (!categories.has(world)) categories.set(world,new Map())
    if (!categories.get(world)!.has(day)) categories.get(world)!.set(day,{ id:'worlds',step:world,station,day,earnedAt })
  }
  const picked = new Map<string,Step>()
  const assign = (world: string, seen: Set<string>): boolean => {
    const options = categories.get(world)!
    for (const day of options.keys()) {
      if (seen.has(day)) continue
      seen.add(day)
      const other = picked.get(day)
      if (!other || assign(other.step,seen)) {
        picked.set(day,options.get(day)!)
        return true
      }
    }
    return false
  }
  for (const category of categories.keys()) assign(category,new Set())
  return [...main.values(), ...Array.from(picked.values()).sort((a,b)=>a.day.localeCompare(b.day))]
}

export async function welcome({db,hash}: Context) {
  const xp = QUEST_XP.promenada
  const result = await db.prepare(`INSERT OR IGNORE INTO quest_claims(passport_hash,quest_id,xp,coins)
    VALUES (?,'promenada',?,?)`).bind(hash,xp,coinsFor(xp)).run()
  return result.meta.changes===1
}

export async function scan(c: Context, raw: string, _signal?:Signal, offerId?:string): Promise<{awarded:QuestId[]; message:string}> {
  const {db,hash,now,room} = c
  const code = raw.trim().toUpperCase()
  const demo = code.startsWith('DEMO-')
  const fixed = demo ? STATIONS.find(st=>c.demo && demoFinishCode(c.demo.id,st)===code)
    : STATIONS.find(st=>st.code===code)
  if (demo && !fixed) throw new Problem('Alege codul QR al profilului demo și al opririi tale.',403)
  const token = fixed ? null : code
  if (!fixed && !/^[A-Z2-9]{10}$/.test(code)) throw new Problem('Cod nerecunoscut. Verifică afișul sau codul primit de la operator.')
  const issued = fixed ? null : await db.prepare(`SELECT c.station,c.expires,v.visitor FROM quest_codes c
    LEFT JOIN quest_visits v ON v.token=c.code WHERE c.code=?`).bind(code).first<{station:string;expires:number;visitor:string|null}>()
  const point = fixed ?? byStation(issued?.station ?? '')
  if (!point || (issued && issued.expires<=now)) throw new Problem('Cod invalid sau expirat. Cere un cod nou la stand.')
  if (issued?.visitor && issued.visitor!==hash) throw new Problem('Acest cod a fost folosit deja.',409)
  const duplicate = { awarded:[] as QuestId[], message:'Ai validat deja această etapă. Soldul a rămas neschimbat.' }
  await check(c)
  if (issued && await db.prepare(`SELECT 1 FROM quest_codes c JOIN quest_rooms r ON c.host=r.host WHERE c.code=? AND r.code<>? AND ?<>''`).bind(code,room,room).first()) throw new Problem('Cod din altă sesiune.',409)
  if (issued?.visitor===hash) return duplicate
  const offer = await offerFor(c)
  if (!offer || offer.key!==offerId) {
    if(await db.prepare('SELECT 1 FROM quest_visits WHERE visitor=? AND station=? AND day=?').bind(hash,point.id,dayInRomania(now)).first()) return duplicate
    throw new Problem('Ai nevoie de o invitație acceptată pentru această oprire.',409)
  }
  if (demo && offer.id!==point.quest) throw new Problem('Alege codul QR al misiunii active.',409)
  if (offer.station!==point.id || !offer.accepted) {
    throw new Problem(offer.station!==point.id ? 'Codul aparține altei opriri. Încheie sau eliberează întâi rezervarea curentă.' : 'Acceptă întâi invitația și apoi scanează din nou.',409)
  }
  const missing=tasksFor(point)[offer.proofs]
  if(missing)throw new Problem(missing.kind==='answer'?'Rezolvă întâi ghicitoarea din Quests.':'Verifică întâi fotografia în Quests.',409)
  const date = dayInRomania(now), time = new Date(now).toISOString(), receipt = crypto.randomUUID()
  // Record only the scanned stop. A demo finish never counts as a physical visit or a loyalty day.
  const {quest,step,zone} = point, world = demo ? null : worldFor(point)
  const actions = [
    db.prepare(`INSERT OR IGNORE INTO quest_visits
      (receipt,visitor,room,zone,series,step,station,world,day,earned_at,token,simulated)
      SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?14
      WHERE (?11 IS NULL OR EXISTS (SELECT 1 FROM quest_codes WHERE code=?11 AND station=?7 AND expires>?12))
        AND NOT EXISTS (SELECT 1 FROM quest_offers WHERE visitor=?2 AND closed IS NULL AND expires>?12 AND (station<>?7 OR accepted=0))
        AND EXISTS (SELECT 1 FROM quest_offers WHERE key=?13 AND visitor=?2 AND room=?3 AND station=?7 AND accepted=1 AND closed IS NULL AND expires>?12)
        AND EXISTS (SELECT 1 FROM quest_presence WHERE visitor=?2 AND day=?9)
        AND NOT EXISTS (SELECT 1 FROM quest_closed WHERE room=?3 AND zone=?4)
        AND ((?5 <> 'worlds' AND NOT EXISTS (SELECT 1 FROM quest_visits WHERE visitor=?2 AND series=?5 AND step=?6))
          OR (?8 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quest_claims WHERE passport_hash=?2 AND quest_id='worlds')
             AND NOT EXISTS (SELECT 1 FROM quest_visits WHERE visitor=?2 AND world=?8 AND day=?9)))`)
      .bind(receipt,hash,room,zone,quest,step,point.id,world,date,time,token,now,offer.key,Number(demo)),
    db.prepare(`UPDATE quest_offers SET closed='completed' WHERE key=? AND visitor=? AND station=? AND closed IS NULL
      AND accepted=1 AND expires>? AND EXISTS(SELECT 1 FROM quest_visits WHERE receipt=?)`).bind(offer.key,hash,point.id,now,receipt),
  ]
  const candidates: QuestId[] = []
  if (quest!=='worlds') {
    const q = byId(quest)!
    candidates.push(quest)
    actions.push(db.prepare(`INSERT OR IGNORE INTO quest_claims(passport_hash,quest_id,xp,coins,earned_at)
      SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM quest_visits WHERE receipt=?)
      AND (SELECT COUNT(DISTINCT step) FROM quest_visits WHERE visitor=? AND series=?)>=?`)
      .bind(hash,quest,q.xp,coinsFor(q.xp),time,receipt,hash,quest,demo ? 1 : q.total))
  }
  if (world) {
    candidates.push('worlds')
    const xp = QUEST_XP.worlds
    actions.push(db.prepare(`INSERT OR IGNORE INTO quest_claims(passport_hash,quest_id,xp,coins,earned_at)
      SELECT ?1,'worlds',?2,?3,?4 WHERE EXISTS(SELECT 1 FROM quest_visits WHERE receipt=?5)
      AND EXISTS(SELECT 1 FROM quest_visits a
        JOIN quest_visits b ON b.visitor=a.visitor AND b.world='play' AND a.day<>b.day
        JOIN quest_visits d ON d.visitor=a.visitor AND d.world='show' AND d.day<>a.day AND d.day<>b.day
        WHERE a.visitor=?1 AND a.world='food')`).bind(hash,xp,coinsFor(xp),time,receipt))
  }
  actions.push(db.prepare('UPDATE quest_presence SET rest=?,zone=?,seen=?,hot=0,quiet=0,since=? WHERE visitor=? AND EXISTS (SELECT 1 FROM quest_visits WHERE receipt=?)')
    .bind(now+900000,zone,now,now,hash,receipt))
  const results = await db.batch(actions)
  if (!results[0].meta.changes) {
    if (token) {
      const used = await db.prepare('SELECT visitor FROM quest_visits WHERE token=?').bind(token).first<{visitor:string}>()
      if (used && used.visitor!==hash) throw new Problem('Acest cod a fost folosit deja.',409)
    }
    const proof = await db.prepare(`SELECT 1 FROM quest_visits WHERE visitor=? AND series=? AND step=?`).bind(hash,quest,step).first()
    if (!proof) throw new Problem('Rezervarea sau codul s-a schimbat. Verifică misiunea activă.',409)
    return duplicate
  }
  const awarded = candidates.filter((_,idx)=>results[idx+2].meta.changes===1)
  return { awarded, message: demo && awarded.length ? 'Misiune demo finalizată.' : point.name + ' · Etapă salvată.' }
}
