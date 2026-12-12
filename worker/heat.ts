import { ensureTables, type Context } from './db.ts'
import { ZONES } from '../src/adventures/quests.ts'

// n8n sends aggregate readings only. A partial batch closes omitted zones.
// A demo room always uses its own operator settings, separate from the feed.
export async function receiveHeat(request: Request, db: D1Database, token?:string) {
  const fail=(status:number)=>Response.json({ok:false},{status})
  if(!token || request.headers.get('Authorization')!=='Bearer '+token) return fail(403)
  if(request.method!=='POST' || !request.headers.get('Content-Type')?.startsWith('application/json'))return fail(400)
  const data=await request.json<{at:number;enabled:boolean;zones:{id:string;occupancy:number;open:boolean}[]}>().catch(()=>null)
  const now=Date.now()
  if(!data || !Number.isSafeInteger(data.at) || data.at>now+5000 || data.at<=now-60000 ||
    typeof data.enabled!=='boolean' || !Array.isArray(data.zones) || data.zones.length>ZONES.length ||
    data.zones.some(r=>!r || !ZONES.some(z=>z.id===r.id) || !Number.isInteger(r.occupancy) ||
      r.occupancy<0 || r.occupancy>100 || typeof r.open!=='boolean') ||
    new Set(data.zones.map(r=>r.id)).size!==data.zones.length)return fail(400)
  await ensureTables(db)
  const id=crypto.randomUUID()
  const current='EXISTS(SELECT 1 FROM quest_heat WHERE id=1 AND revision=?1)'
  const values=ZONES.map(z=>{
    const row=data.zones.find(r=>r.id===z.id)
    return [z.id,row?.occupancy??100,Number(row?.open??false)]
  })
  const payload=JSON.stringify(values)
  const result=await db.batch([
    db.prepare(`INSERT INTO quest_heat(id,revision,observed,enabled) VALUES(1,?,?,?)
      ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,observed=excluded.observed,enabled=excluded.enabled
      WHERE excluded.observed>observed`).bind(id,data.at,Number(data.enabled)),
    db.prepare(`INSERT OR REPLACE INTO quest_limits(room,zone,occupancy)
      SELECT '',json_extract(value,'$[0]'),json_extract(value,'$[1]') FROM json_each(?2) WHERE ${current}`).bind(id,payload),
    db.prepare(`DELETE FROM quest_closed WHERE room='' AND ${current}`).bind(id),
    db.prepare(`INSERT INTO quest_closed(room,zone) SELECT '',json_extract(value,'$[0]')
      FROM json_each(?2) WHERE json_extract(value,'$[2]')=0 AND ${current}`).bind(id,payload),
    db.prepare(`UPDATE quest_offers SET closed='unavailable' WHERE room='' AND closed IS NULL AND ${current}
      AND (zone IN (SELECT zone FROM quest_closed WHERE room='') OR (accepted=0 AND ?2=0))`).bind(id,Number(data.enabled)),
  ])
  return Response.json({ok:true,updated:!!result[0].meta.changes})
}
export async function readyForOffers(c:Context) {
  if(c.room || !c.feed)return true
  const row=await c.db.prepare('SELECT 1 FROM quest_heat WHERE enabled=1 AND observed>?').bind(c.now-60000).first()
  return !!row
}
