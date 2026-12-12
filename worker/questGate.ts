import { ZONES } from '../src/adventures/quests.ts'
import { activationPattern, atScreen, locate, screens, protectedAreas, type Signal } from '../src/adventures/venue.ts'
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
export async function stop(c:Context) {
  await c.db.batch([
    c.db.prepare('DELETE FROM quest_presence WHERE visitor=?').bind(c.hash),
    c.db.prepare("UPDATE quest_offers SET closed='released' WHERE visitor=? AND closed IS NULL").bind(c.hash),
  ])
}
export function position(c:Context, s?:Signal) {
  const zone = s?.consent===true && s.visible===true && locate(s.fix,c.now)
  if (!zone) throw new Problem('Localizarea nu confirmă prezența în NIBIRU. Apropie-te de ecran și încearcă din nou.',403)
  return zone
}
export async function check(c:Context,s?:Signal,destination?:string) {
  const zone = position(c,s)
  const row=await presence(c)
  if(!row || row.day!==dayInRomania(c.now)) throw new Problem('Scanează QR-ul de pornire de pe un ecran NIBIRU.',403)
  if(destination && !atScreen(s!.fix,destination,c.now)) throw new Problem('Apropie-te de punctul de validare al misiunii tale.',403)
  return zone
}
export async function activate(c:Context,code:string,s:Signal) {
  const zone = position(c,s)
  if(!Number.isInteger(s.size) || s.size<1 || s.size>6)throw new Problem('Confirmă numărul de persoane pentru vizita de azi.',409)
  if(!Array.isArray(s.priorities) || s.priorities.length>3 || s.priorities.some(id=>!['summer','secret','beat','taste','worlds'].includes(id)))throw new Problem('Verifică preferințele.')
  if (typeof code!=='string' || !activationPattern.test(code)) throw new Problem('Scanează QR-ul de pornire de pe ecran.')
  const slot = Math.floor(c.now/rotation)
  const ok = await c.db.prepare('SELECT 1 FROM quest_screens WHERE zone=? AND code=? AND slot BETWEEN ? AND ?')
    .bind(zone,code,slot-1,slot).first()
  if (!ok || !atScreen(s.fix,zone,c.now)) throw new Problem('Scanează din nou codul de pe ecranul lângă care te afli.',403)
  await c.db.prepare(`INSERT INTO quest_presence(visitor,day,seen,zone,quiet,hot,since,last_offer)
    VALUES(?,?,?,?,0,0,?,0) ON CONFLICT(visitor) DO UPDATE SET day=excluded.day,seen=excluded.seen,
    zone=excluded.zone,quiet=0,hot=0,since=excluded.since,last_offer=0 WHERE day<>excluded.day`)
    .bind(c.hash,dayInRomania(c.now),c.now,zone,c.now).run()
}
export type Window = { start:number; total:number; source:string; reason:'first'|'crowd'|'hour'; signal:Signal }
export async function observe(c:Context,s:Signal,p:Progress):Promise<Window|null> {
  const source=position(c,s)
  const [old,day]=await Promise.all([presence(c),daily(c)])
  if(!old || old.day!==dayInRomania(c.now))throw new Problem('Scanează QR-ul de pornire de pe un ecran NIBIRU.',403)
  const origin=p.zones.find(z=>z.id===source)
  const critical=!!origin?.open && origin.occupancy>=90
  const gap=c.now-old.seen
  const linked=gap>=0 && gap<=60000
  const same=linked && old.zone===source
  const since=critical && same && old.hot ? old.since:c.now
  const elapsed=linked && old.last_offer!==day.last ? Math.max(0,c.now-Math.max(day.last,old.seen)) : 0
  const quiet=critical || old.hot ? 0 : old.last_offer!==day.last ? elapsed : old.quiet+(linked?gap:0)
  const result=await c.db.prepare(`UPDATE quest_presence SET seen=?,zone=?,quiet=?,hot=?,since=?,last_offer=?
    WHERE visitor=? AND day=? AND seen=? AND seen<=?`).bind(c.now,source,quiet,Number(critical),since,day.last,
      c.hash,old.day,old.seen,c.now).run()
  if(!result.meta.changes || p.offer || day.total>=5 || old.rest>c.now ||
    !s.available || !Number.isFinite(s.minutes) || s.minutes<=0 || protectedAreas.includes(source) ||
    !origin?.open && source!=='promenada')return null
  const reason=day.total===0?'first':critical && c.now-since>=15000?'crowd':quiet>=3600000?'hour':null
  if(!reason || day.last && c.now-day.last<900000)return null
  return {start:day.start,total:day.total,source,reason,signal:s}
}
export const sourceBaseline = (id:string) => ZONES.find(z=>z.id===id)?.occupancy ?? 0
