import { ZONES } from '../src/adventures/quests.ts'
import { activationPattern, screens, protectedAreas, type Signal } from '../src/adventures/venue.ts'
import { Problem, codeFor, dayInRomania, type Context } from './db.ts'
import type { Progress } from '../src/passport/types.ts'

const rotation = 90000
export async function screenCodes(db:D1Database,now:number) {
  const slot = Math.floor(now/rotation)
  const batch = await db.batch<{zone:string;code:string}>([
    db.prepare('DELETE FROM quest_screens WHERE slot<?').bind(slot-1),
    db.prepare('DELETE FROM quest_presence WHERE day<?').bind(dayInRomania(now)),
    ...screens.map(id=>db.prepare('INSERT OR IGNORE INTO quest_screens(zone,slot,code) VALUES(?,?,?)')
      .bind(id,slot,'START-'+codeFor(16))),
    db.prepare('SELECT zone,code FROM quest_screens WHERE slot=?').bind(slot),
  ])
  return { codes: batch[batch.length-1].results, expires:(slot+1)*rotation }
}

type Presence = { day:string; seen:number; zone:string; quiet:number; hot:number; since:number; last_offer:number; rest:number }
export async function presence({db,hash}:Context) {
  return db.prepare('SELECT * FROM quest_presence WHERE visitor=?').bind(hash).first<Presence>()
}
// Calculate the actual local midnight even on the two DST change dates.
let cachedDay="", cachedStart=0
function midnight(now:number) {
  const today = dayInRomania(now)
  if(today===cachedDay)return cachedStart
  let a = Date.parse(today+'T00:00:00Z')-4*3600000, b = a+4*3600000
  while (b-a>1) {
    const m=Math.floor((a+b)/2)
    if(dayInRomania(m)===today)b=m
    else a=m
  }
  cachedDay=today; cachedStart=b
  return b
}
export async function daily({db,hash,now}:Context) {
  const start = midnight(now)
  const r = await db.prepare('SELECT count(*) AS total, coalesce(max(created),0) AS last FROM quest_offers WHERE visitor=? AND created>=?')
    .bind(hash,start).first<{total:number;last:number}>()
  return {start,total:r?.total??0,last:r?.last??0}
}
export async function nextTime(c:Context,last:number,rest:number) {
  const next=Math.max(last+900000,rest)
  if(!c.demo || !last || next<=c.now)return next
  const skipped=await c.db.prepare('SELECT skipped FROM quest_demo_clock WHERE visitor=?').bind(c.hash).first<number>('skipped')
  return skipped===last ? 0 : next
}

// The simulator only changes the current presence of an activated fictional passport.
// Advancing a rest period doesn't change the offer history, day, rewards or expiry.
export async function demoMove(c:Context,zone:string,skipRest=false) {
  if(!c.demo)throw new Problem('GPS demo este disponibil doar pentru profilurile demonstrative.',403)
  if(!ZONES.some(z=>z.id===zone))throw new Problem('Alege o zonă de pe hartă.')
  const old=await check(c)
  const {db,hash,now}=c
  if(skipRest) {
    const {last}=await daily(c)
    if(!last || old.zone!==zone)throw new Problem('Reverifică pauza în zona curentă.',409)
    const result=await db.prepare(`INSERT OR REPLACE INTO quest_demo_clock(visitor,skipped)
      SELECT ?1,?2 WHERE NOT EXISTS(SELECT 1 FROM quest_offers WHERE visitor=?1 AND closed IS NULL AND expires>?3)
      AND EXISTS(SELECT 1 FROM quest_presence WHERE visitor=?1 AND day=?4 AND zone=?5)`)
      .bind(hash,last,now,old.day,zone).run()
    if(!result.meta.changes)throw new Problem('Ai deja o invitație. Verifică mai întâi Quests.',409)
  }
  const changed=old.zone!==zone
  const moved=db.prepare(`UPDATE quest_presence SET zone=?,seen=?,hot=0,since=?,quiet=0,
    rest=CASE WHEN ?=1 THEN 0 ELSE rest END WHERE visitor=? AND day=? AND seen=? AND zone=?`)
    .bind(zone,now,now,Number(skipRest),hash,old.day,old.seen,old.zone)
  if((changed||skipRest) && !(await moved.run()).meta.changes)throw new Problem('Poziția s-a schimbat. Încearcă din nou.',409)
}
export async function stop(c:Context) {
  await c.db.batch([
    c.db.prepare('DELETE FROM quest_presence WHERE visitor=?').bind(c.hash),
    c.db.prepare("UPDATE quest_offers SET closed='released' WHERE visitor=? AND closed IS NULL").bind(c.hash),
  ])
}
export async function check(c:Context) {
  const row=await presence(c)
  if(!row || row.day!==dayInRomania(c.now)) throw new Problem('Scanează QR-ul de pornire de pe un ecran NIBIRU.',403)
  return row
}
export async function activate(c:Context,code:string,s:Signal) {
  if(!Number.isInteger(s.size) || s.size<1 || s.size>6)throw new Problem('Confirmă numărul de persoane pentru vizita de azi.',409)
  if(!Array.isArray(s.priorities) || s.priorities.length>3 || s.priorities.some(id=>!['summer','secret','beat','taste','worlds'].includes(id)))throw new Problem('Verifică preferințele.')
  if (typeof code!=='string' || !activationPattern.test(code)) throw new Problem('Scanează QR-ul de pornire de pe ecran.')
  const slot = Math.floor(c.now/rotation)
  // Only the rotating code stored by the Worker determines the starting screen.
  const screen = await c.db.prepare('SELECT zone FROM quest_screens WHERE code=? AND slot BETWEEN ? AND ?')
    .bind(code,slot-1,slot).first<{zone:string}>()
  if (!screen || !screens.includes(screen.zone)) throw new Problem('Codul de pornire nu mai este valabil. Scanează din nou ecranul.',403)
  await c.db.prepare(`INSERT INTO quest_presence(visitor,day,seen,zone,quiet,hot,since,last_offer)
    VALUES(?,?,?,?,0,0,?,0) ON CONFLICT(visitor) DO UPDATE SET day=excluded.day,seen=excluded.seen,
    zone=excluded.zone,quiet=0,hot=0,since=excluded.since,last_offer=0,
    rest=CASE WHEN day=excluded.day THEN rest ELSE 0 END
    WHERE day<>excluded.day OR (zone<>excluded.zone AND NOT EXISTS (
      SELECT 1 FROM quest_offers WHERE visitor=excluded.visitor AND closed IS NULL AND expires>excluded.seen))`)
    .bind(c.hash,dayInRomania(c.now),c.now,screen.zone,c.now).run()
}
export type Window = { start:number; total:number; source:string; reason:'first'|'crowd'|'hour'; signal:Signal }
export async function observe(c:Context,s:Signal,p:Progress,requested=false):Promise<Window|null> {
  const [old,day]=await Promise.all([check(c),daily(c)])
  const source=old.zone
  const origin=p.zones.find(z=>z.id===source)
  const crowded=!!origin?.open && origin.occupancy>50
  const gap=c.now-old.seen
  const linked=gap>=0 && gap<=60000
  const since=crowded && linked && old.hot ? old.since:c.now
  const elapsed=linked && old.last_offer!==day.last ? Math.max(0,c.now-Math.max(day.last,old.seen)) : 0
  const quiet=crowded || old.hot ? 0 : old.last_offer!==day.last ? elapsed : old.quiet+(linked?gap:0)
  const result=await c.db.prepare(`UPDATE quest_presence SET seen=?,quiet=?,hot=?,since=?,last_offer=?
    WHERE visitor=? AND day=? AND seen=? AND seen<=? AND zone=?`).bind(c.now,quiet,Number(crowded),since,day.last,
      c.hash,old.day,old.seen,c.now,source).run()
  if(!result.meta.changes || p.offer || day.total>=5 || old.rest>c.now ||
    !s.available || !Number.isFinite(s.minutes) || s.minutes<=0 || protectedAreas.includes(source) ||
    !origin?.open && source!=='promenada')return null
  const reason=day.total===0 || requested?'first':crowded && c.now-since>=15000?'crowd':quiet>=3600000?'hour':null
  if(!reason || day.last && await nextTime(c,day.last,old.rest)>c.now)return null
  return {start:day.start,total:day.total,source,reason,signal:s}
}
