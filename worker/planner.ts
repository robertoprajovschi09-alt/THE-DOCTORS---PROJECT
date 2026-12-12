import { available, demoZones, parseSuggestions, validInput, type Item, type PlanInput } from '../src/planner/evening.ts'
import { VARIANTS } from '../src/planner/itineraries.ts'

// Capacity and closures can differ by demo session. The client can narrow the
// catalog further but cannot supply new items, descriptions, prices or durations.
const zones = demoZones.map(zone => ({ ...zone, free: zone.capacity }))
const headers = { 'Cache-Control': 'no-store' }
const error = (status: number, code: string, extra = {}) =>
  Response.json({ error: code }, { status, headers: { ...headers, ...extra } })

async function readPlan(body: ReadableStream<Uint8Array>): Promise<{ input?: unknown; eligible?: unknown }> {
  const bytes = new Uint8Array(4096)
  let length = 0
  for await (const chunk of body) {
    if (length + chunk.length > bytes.length) throw new RangeError()
    bytes.set(chunk, length)
    length += chunk.length
  }
  return JSON.parse(new TextDecoder().decode(bytes.subarray(0, length))) ?? {}
}

// n8n (Răzvan) ordonează aceleași locuri, cu aceleași reguli. Dacă nu răspunde
// la timp sau răspunde greșit, continuăm cu Workers AI, apoi cu ordinea locală.
type N8nEnv = { N8N_URL?: string; N8N_KEY?: string }
async function askN8n(env: N8nEnv, input: PlanInput, pool: Item[]) {
  if (!env.N8N_URL || !env.N8N_KEY) return null
  try {
    const response = await fetch(env.N8N_URL.replace(/\/$/, '') + '/webhook/nibiru/d1/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Nibiru-Key': env.N8N_KEY },
      body: JSON.stringify({ input, catalog: pool }),
      signal: AbortSignal.timeout(6000),
    })
    if (!response.ok) return null
    const data = await response.json() as { suggestions?: unknown }
    return parseSuggestions(data.suggestions, pool)
  } catch {
    return null
  }
}

const instructions = `Rank NIBIRU's available catalog for the visit's first evening in Romania, using the dates, hours, group type, interests and favorites. Times after midnight belong to that evening. Use only exact item IDs from catalog. Prices are lei per person, durations are minutes. Return three different ordered lists of 6–8 unique IDs (fewer only if necessary). These are ranked candidates including backups. The app fits stops into the chosen interval with 15 minutes walking time between stops.
Each list needs exactly one street item if meal is true, otherwise none. Prioritize a suitable first activity, then the meal, then a varied mix of experiences at different venues. Use different leading activities where possible. Consider light for sunset photos and neon.
Economic: cheapest street meal and free activities. For sports fans, start with basketball if available. Echilibrat: match favorites, balance free activities with one paid activity. Descoperire: explore distinct attractions and new flavors. Return JSON only.`

async function rank(ai: Ai, input: PlanInput, pool: Item[]) {
  // Select fields explicitly. Extra request fields, cookies and visitor identity
  // are neither included in the prompt nor persisted.
  const { group, size, from, to, start, end, interests, avoidCrowds, meal } = input
  const ids = pool.map(i => i.id)
  const favorites = input.favorites.filter(id => ids.includes(id))
  const visit = { group, size, from, to, start, end, interests, avoidCrowds, meal, favorites }
  const meals = pool.filter(i => i.kind === 'street').map(i => i.id)
  const possible = ids.length - meals.length + Number(meal)
  const ranking = {
    type: 'array', items: { type: 'string', enum: ids },
    minItems: Math.min(6, possible), maxItems: Math.min(8, possible),
  }
  const result = await ai.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
    messages: [
      { role: 'system', content: instructions },
      { role: 'user', content: JSON.stringify({ visit, catalog: pool }) },
    ],
    temperature: 0.25, max_tokens: 320,
    response_format: {
      type: 'json_schema',
      json_schema: {
        type: 'object', additionalProperties: false, required: VARIANTS,
        properties: Object.fromEntries(VARIANTS.map(key => [key, ranking])),
      },
    },
  }, { signal: AbortSignal.timeout(8000) })

  const raw = typeof result === 'object' && result && 'response' in result ? result.response : result
  const suggestions = parseSuggestions(typeof raw === 'string' ? JSON.parse(raw) : raw, pool)
  if (!suggestions) return null
  for (const key of VARIANTS) {
    // Constrained decoding may repeat an item or propose a second meal. Keep
    // usable model choices, never accept a fabricated product or missing plan.
    const list = suggestions[key]
    const main = list.find(id => meals.includes(id))
    if ((meal && !main) || list.length < Math.min(3, possible)) return null
    suggestions[key] = list.filter(id => id === main || !meals.includes(id))
  }
  return suggestions
}

export async function plannerApi(request: Request, env: Pick<Env, 'AI' | 'PLAN_LIMIT'> & N8nEnv) {
  if (request.method !== 'POST') return error(405, 'METHOD_NOT_ALLOWED', { Allow: 'POST' })
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return error(415, 'JSON_REQUIRED')
  }
  if (!request.body) return error(400, 'INVALID_INPUT')
  let data
  try {
    data = await readPlan(request.body)
  } catch (e) {
    return e instanceof RangeError ? error(413, 'TOO_LARGE') : error(400, 'INVALID_INPUT')
  }
  const { input, eligible } = data
  if (!validInput(input) || !Array.isArray(eligible) || !eligible.length) return error(400, 'INVALID_INPUT')
  const pool = available(input, zones).filter(item => eligible.includes(item.id))
  if (pool.length !== eligible.length) return error(400, 'INVALID_CATALOG')
  if (input.meal && !pool.some(i => i.kind === 'street')) return error(422, 'NO_MEAL')
  try {
    // Limit this public demo route per Cloudflare location, without storing IPs.
    const { success } = await env.PLAN_LIMIT.limit({ key: '/api/plan' })
    if (!success) return error(429, 'RATE_LIMITED', { 'Retry-After': '60' })
    const fromN8n = await askN8n(env, input, pool)
    if (fromN8n) return Response.json({ suggestions: fromN8n, source: 'n8n' }, { headers })
    if (!env?.AI) return error(503, 'AI_UNAVAILABLE')
    const suggestions = await rank(env.AI, input, pool)
    if (!suggestions) return error(502, 'INVALID_SUGGESTIONS')
    return Response.json({ suggestions }, { headers })
  } catch {
    return error(503, 'AI_UNAVAILABLE')
  }
}
