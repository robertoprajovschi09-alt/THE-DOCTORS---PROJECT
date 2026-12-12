// The printed code identifies this demo location. It is not proof of physical presence.
const promenade = { id: 'promenada', code: 'promenada-p7x3k9', xp: 50, coins: 10 }
const sessionName = 'doctors_passport'
const sessionPattern = /(?:^|;\s*)doctors_passport=([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})(?:;|$)/
type Totals = { xp: number; coins: number; earnedAt: string | null }

async function passportHash(id: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id))
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('')
}

export async function passportApi(request: Request, db: D1Database, claim: boolean) {
  const headers = new Headers({ 'Cache-Control': 'private, no-store', Vary: 'Cookie' })
  const fail = (status: number, error: string) => Response.json({ ok: false, error }, { status, headers })
  const method = claim ? 'POST' : 'GET'
  if (request.method !== method) {
    headers.set('Allow', method)
    return fail(405, 'METHOD_NOT_ALLOWED')
  }

  const cookie = request.headers.get('Cookie')?.match(sessionPattern)?.[1]
  if (claim) {
    const site = request.headers.get('Sec-Fetch-Site')
    if (site && site !== 'same-origin') return fail(403, 'WRONG_ORIGIN')
    if (!cookie) return fail(401, 'SESSION_REQUIRED')
    if (request.headers.get('X-Quest-Code') !== promenade.code) return fail(400, 'INVALID_CODE')
  }

  const session = cookie ?? crypto.randomUUID()
  if (!cookie) {
    const url = new URL(request.url)
    const local = url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)
    headers.set('Set-Cookie', `${sessionName}=${session}; Path=/api; Max-Age=2592000; HttpOnly; SameSite=Lax${local ? '' : '; Secure'}`)
  }
  try {
    const hash = await passportHash(session)
    const totals = db.prepare(`
      SELECT COALESCE(SUM(xp), 0) AS xp, COALESCE(SUM(coins), 0) AS coins,
             MAX(CASE WHEN quest_id = ? THEN earned_at END) AS earnedAt
      FROM quest_claims WHERE passport_hash = ?
    `).bind(promenade.id, hash)
    let row: Totals | null
    let awarded: boolean | undefined
    if (claim) {
      // The primary key prevents duplicate awards even if two scans arrive together.
      const insert = db.prepare(`
        INSERT INTO quest_claims (passport_hash, quest_id, xp, coins) VALUES (?, ?, ?, ?)
        ON CONFLICT (passport_hash, quest_id) DO NOTHING
      `).bind(hash, promenade.id, promenade.xp, promenade.coins)
      const [write, read] = await db.batch<Totals>([insert, totals])
      awarded = write.meta.changes === 1
      row = read.results[0]
    } else {
      row = await totals.first<Totals>()
    }
    if (!row || (claim && !row.earnedAt)) return fail(503, 'STORAGE_UNAVAILABLE')
    return Response.json({ ok: true, data: { ...row, completed: !!row.earnedAt, awarded } }, { headers })
  } catch {
    return fail(503, 'STORAGE_UNAVAILABLE')
  }
}
