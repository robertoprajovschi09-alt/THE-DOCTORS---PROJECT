import { QUEST_XP, coinsFor, levelOf, norm, type QuestId } from '../src/passport/rules.ts'

const sessionName = 'doctors_passport'
const sessionPattern = /(?:^|;\s*)doctors_passport=([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})(?:;|$)/
type ClaimRow = { id: QuestId; xp: number; coins: number; earnedAt: string }

export function isQuestId(id: string): id is QuestId {
  return Object.hasOwn(QUEST_XP, id)
}

// Codes and the Hype simulation are for the demo. They cannot prove physical presence.
const answers: Record<Exclude<QuestId, 'promenada'>, (value: string) => boolean> = {
  luno: value => norm(value) === 'luno27',
  roata: value => ['roata', 'roatapanoramica', 'roatamare', 'ochiul'].includes(norm(value)),
  hype: value => value === 'demo-hype',
  parola: value => norm(value) === 'orbita',
  quiz: value => value === '1',
}

async function validAnswer(request: Request, id: keyof typeof answers) {
  const type = request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()
  if (type !== 'application/json' || !request.body) return false
  try {
    // Limit even streamed requests with no Content-Length. Never store raw answers.
    const reader = request.body.getReader()
    const bytes = new Uint8Array(1024)
    let size = 0
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      if (size + value.byteLength > bytes.length) {
        await reader.cancel()
        return false
      }
      bytes.set(value, size)
      size += value.byteLength
    }
    const input = JSON.parse(new TextDecoder().decode(bytes.subarray(0, size)))
    return typeof input?.answer === 'string' && input.answer.length <= 128 && answers[id](input.answer.trim())
  } catch {
    return false
  }
}

async function passportHash(id: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id))
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('')
}

export async function passportApi(request: Request, db: D1Database, claim?: QuestId) {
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
    if (claim === 'promenada') {
      if (request.headers.get('X-Quest-Code') !== 'promenada-p7x3k9') return fail(400, 'INVALID_CODE')
    } else if (!await validAnswer(request, claim)) return fail(400, 'INVALID_ANSWER')
  }

  const session = cookie ?? crypto.randomUUID()
  if (!cookie) {
    const url = new URL(request.url)
    const local = url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)
    headers.set('Set-Cookie', `${sessionName}=${session}; Path=/api; Max-Age=2592000; HttpOnly; SameSite=Lax${local ? '' : '; Secure'}`)
  }
  try {
    const hash = await passportHash(session)
    const ledger = db.prepare(`
      SELECT quest_id AS id, xp, coins, earned_at AS earnedAt
      FROM quest_claims WHERE passport_hash = ? ORDER BY earned_at, rowid
    `).bind(hash)
    let rows: ClaimRow[]
    let awarded: boolean | undefined
    if (claim) {
      // The unique key prevents duplicates. Read the resulting ledger in the same transaction.
      const reward = QUEST_XP[claim]
      const insert = db.prepare(`
        INSERT INTO quest_claims (passport_hash, quest_id, xp, coins) VALUES (?, ?, ?, ?)
        ON CONFLICT (passport_hash, quest_id) DO NOTHING
      `).bind(hash, claim, reward, coinsFor(reward))
      const [write, read] = await db.batch<ClaimRow>([insert, ledger])
      awarded = write.meta.changes === 1
      rows = read.results
      if (!rows.some(row => row.id === claim)) return fail(503, 'STORAGE_UNAVAILABLE')
    } else {
      rows = (await ledger.all<ClaimRow>()).results
    }
    const xp = rows.reduce((sum, row) => sum + row.xp, 0)
    const coins = rows.reduce((sum, row) => sum + row.coins, 0)
    const stamps = rows.map(({ id, earnedAt }) => ({ id, earnedAt }))
    // Existing Promenada links still use these two fields to decide whether to offer the QR reward.
    const earnedAt = rows.find(row => row.id === 'promenada')?.earnedAt ?? null
    const data = { xp, coins, level: levelOf(xp), stamps, completed: !!earnedAt, earnedAt, awarded }
    return Response.json({ ok: true, data }, { headers })
  } catch {
    return fail(503, 'STORAGE_UNAVAILABLE')
  }
}
