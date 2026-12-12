// Displayable options from the old passport. This module has no browser or UI
// imports, and no demo selections are used unless the caller supplies them.
export const legacyOptions = {
  muzica: ['Pop', 'House', 'Techno', 'Muzică comercială', 'Electronică', 'Rock', 'Hip-hop', 'Latino', 'Manele', 'Acustic'],
  artisti: ['Lunera', 'Mada', 'Dariox', 'Kayro', 'Nova D.', 'The Midnights'],
  mancare: ['Burgeri', 'Pizza', 'Street food', 'Crispy chicken', 'Fresh bowls', 'Fructe de mare', 'Grill', 'Asiatică', 'Vegetarian', 'Deserturi'],
  atractii: ['Roata panoramică', 'Baschet', 'Padel', 'Muzeul Planetelor', 'Tiroliană', 'Gaming', 'Zone foto', 'Carusele', 'Jocuri VR', 'Patinaj pe role'],
  spectacole: ['Spectacole de familie', 'Spectacole live', 'Magie', 'DJ Sets', 'Stand-up', 'Concerte', 'Cabaret', 'Circ și acrobații', 'Proiecții imersive', 'Expoziții interactive'],
  recompense: ['Reduceri la mâncare', 'Experiențe gratuite', 'Bilete', 'Monede', 'Merchandise', 'Experiențe premium', 'Oferte pentru două persoane', 'Intrări la activități'],
}
export type LegacyKey = keyof typeof legacyOptions
export type Answers = Record<LegacyKey, string[]>
type Other = Partial<Record<LegacyKey, string>>
type Details = { answers: Partial<Answers>; other: Other; unmapped: Partial<Answers> }
const keys = Object.keys(legacyOptions) as LegacyKey[]
const detailsKey = 'nibiru.passport.details.v2'

function retired(value: string) {
  const name = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ')
  return /^(stampile de colectie|collectible stamps|collection stamps)$/i.test(name)
}

function separate(key: LegacyKey, values: unknown[]) {
  const selected = new Set<string>()
  const unmapped = new Set<string>()
  for (const raw of values) {
    if (typeof raw !== 'string') continue
    const value = raw.trim().normalize('NFC')
    if (!value || value.length > 100 || retired(value)) continue
    if (legacyOptions[key].includes(value)) selected.add(value)
    else unmapped.add(value)
  }
  return { selected: [...selected], unmapped: [...unmapped] }
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function load(key: string, strict: boolean): Record<string, unknown> {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return {}
    const data: unknown = JSON.parse(raw)
    if (record(data)) return data
    throw new Error('Invalid passport details')
  } catch (error) {
    if (strict) throw error
    return {}
  }
}

// Keep both v1 records unchanged for recovery. The first explicit edit writes
// one atomic v2 snapshot. An empty selection suppresses any demo fallback.
function snapshot(suffix: string, strict: boolean): Details {
  const stored = load(detailsKey + suffix, strict)
  const current = record(stored.answers) && record(stored.other) && record(stored.unmapped)
  if (strict && !current && Object.keys(stored).length) throw new Error('Unknown passport format')
  const answers = current ? stored.answers as Record<string, unknown> : load('nibiru.passport.answers.v1' + suffix, strict)
  const other = current ? stored.other as Record<string, unknown> : load('nibiru.passport.other.v1' + suffix, strict)
  const previous = current ? stored.unmapped as Record<string, unknown> : {}
  const result: Details = { answers: {}, other: {}, unmapped: {} }
  for (const key of keys) {
    const list = answers[key]
    const unknown = previous[key]
    if (Array.isArray(list) || Array.isArray(unknown)) {
      const split = separate(key, [...(Array.isArray(list) ? list : []), ...(Array.isArray(unknown) ? unknown : [])])
      result.answers[key] = split.selected
      if (split.unmapped.length) result.unmapped[key] = split.unmapped
    }
    const text = other[key]
    if (typeof text === 'string' && text.trim() && text.trim().length <= 60 && !retired(text.trim())) {
      result.other[key] = text.trim()
    }
  }
  return result
}

export function readLegacy(suffix: string, fallback?: Answers): { answers: Answers; other: Other } {
  const state = snapshot(suffix, false)
  const answers = {} as Answers
  for (const key of keys) {
    answers[key] = state.answers[key] ?? separate(key, fallback?.[key] ?? []).selected
  }
  return { answers, other: state.other }
}

export function saveLegacy(suffix: string, key: LegacyKey, values: string[], other: string): boolean {
  if (!Object.hasOwn(legacyOptions, key) || !Array.isArray(values) || typeof other !== 'string' || other.trim().length > 60) return false
  try {
    const state = snapshot(suffix, true)
    const { selected, unmapped } = separate(key, values)
    state.answers[key] = selected
    if (unmapped.length) state.unmapped[key] = [...new Set([...(state.unmapped[key] ?? []), ...unmapped])]
    const text = other.trim()
    if (text && !retired(text)) state.other[key] = text
    else delete state.other[key]
    localStorage.setItem(detailsKey + suffix, JSON.stringify(state))
    return true
  } catch {
    // A failed read must never become an empty overwrite.
    return false
  }
}
