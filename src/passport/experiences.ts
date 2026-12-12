import type { Series } from './types.ts'
import type { Visit } from '../visit/profile.ts'

export const questions = {
  reason: {
    title: 'De ce vii la Nibiru?', hint: 'Alege tot ce se potrivește. Poți selecta mai multe.',
    en: 'Why are you coming to Nibiru?', help: 'Choose all that apply. You can select more than one.',
    multi: true, offset: 0,
    options: [
      ['Vreau să petrec', 'Cluburi, concerte, Nibiru Arena', 'To party', 'Clubs, concerts, Nibiru Arena'],
      ['Vreau să mă relaxez', 'Dining, shopping, sunset', 'To relax'],
      ['Vin la un festival', 'Beach Please!, Galaxia, Nebula X, Retrograde', 'A festival'],
      ['Vin cu familia', 'Kid-friendly, loc de joacă și distracție, dining', 'Family time', 'Playgrounds, activities and dining'],
      ['Vreau să explorez tot', 'Vreau să am experiența full', 'To explore everything', 'I want the full experience'],
      ['Vin cu gașca', 'Puțin din toate', 'Time with friends', 'A little of everything'],
    ],
  },
  group: {
    title: 'Cu cine vii?', hint: 'Alege tipul de grup. Te ajutăm cu recomandări potrivite.',
    en: 'Who are you coming with?', help: 'Choose a group type for relevant recommendations.',
    multi: false, offset: 6,
    options: [
      ['Solo adventurer', 'Vin singur/ă, open to meet', 'Solo adventurer', 'On my own, open to meeting people'],
      ['Cuplu', 'Date night, romantic vibes', 'Couple'],
      ['Gașcă de fete', 'Girls night out, 3-8 persoane', 'Girls’ group', 'Girls night out, 3-8 people'],
      ['Gașcă de băieți', 'Boys night, 3-8 persoane', 'Boys’ group', 'Boys night, 3-8 people'],
      ['Gașcă de studenți', 'Grup mare, 5-20 persoane', 'Student group', 'Large group, 5-20 people'],
      ['Familie cu copii', 'Adulți + copii, activități diverse', 'Family with kids', 'Adults and children, various activities'],
      ['VIP', 'Experiență premium, bottle service exclusiv', 'VIP', 'Premium experience, exclusive bottle service'],
      ['Teambuilding', 'Colegi de muncă, corporate fun memorabil', 'Team building', 'Colleagues and corporate activities'],
    ],
  },
  music: {
    title: 'Ce muzică te mișcă?', hint: 'Alege tot ce-ți place. Poți selecta oricâte genuri.',
    en: 'What music moves you?', help: 'Select as many genres as you like.',
    multi: true, offset: 14,
    options: [
      ['Hip-Hop / Trap', 'A$AP Rocky, 21 Savage, Yeat'], ['Retro / Nostalgia', 'Usher, Pitbull, Nelly Furtado'],
      ['Latino / Reggaeton', 'J Balvin, Maluma, Anitta'], ['Pop / Mainstream', 'Dua Lipa, Rihanna, Inna'],
      ['Afrobeats', 'Burna Boy, Wizkid, Black Coffee'], ['Manele / Balkan', 'Vali Vijelie, Florin Salam'],
      ['EDM / Electronic', 'Martin Garrix, Fisher, Nicky Romero'], ['Rock / Alternative', 'Arctic Monkeys, Imagine Dragons'],
      ['R&B / Soul', 'The Weeknd, SZA'], ['Techno / Underground', 'Afterhours, minimal, deep'],
    ],
  },
  interests: {
    title: 'Ce te mai atrage?', hint: 'Pe lângă muzică, ce experiențe vrei să trăiești în Nibiru?',
    en: 'What else interests you?', help: 'Apart from music, what would you like to experience at Nibiru?',
    multi: true, offset: 24,
    options: [
      ['Live concerts'], ['Stand-up comedy'], ['Street food'], ['Shopping & Fashion'], ['Sports & Karting'],
      ['Gaming & Arcade'], ['Art & Installations'], ['Fine dining & Cocktails'], ['Beauty & Wellness'],
    ],
  },
  smoking: {
    title: 'Ești fumător?', hint: 'Ne ajută să îți personalizăm experiența la festival.',
    en: 'Do you smoke?', help: 'This helps us personalize your festival experience.',
    multi: false, offset: 33, options: [['Da', '', 'Yes'], ['Nu', '', 'No']],
  },
}
export type Field = keyof typeof questions
export const fields = Object.keys(questions) as Field[]
export type Preferences = Record<Field, string[]>
export const exampleAnswers: Record<string, Partial<Preferences>> = {
  mara: { group: ['Familie cu copii'], music: ['Pop / Mainstream'], interests: ['Gaming & Arcade'], reason: ['Vreau să explorez tot'] },
  familia_popescu: { group: ['Familie cu copii'] },
  alex_explorer: { group: ['Solo adventurer'] },
  maria_david: { group: ['Cuplu'] },
}

function allowed(field: Field, values: unknown) {
  if (!Array.isArray(values)) return []
  const q = questions[field]
  const result = q.options.map(o => o[0]).filter(v => values.includes(v))
  return q.multi ? result : result.slice(0, 1)
}

export function translated(field: Field, value: string, english: boolean) {
  const match = questions[field].options.find(o => o[0] === value)
  return english ? match?.[2] || value : value
}

const key = (scope: string, field: Field) => 'nibiru.experiences.v1' + scope + '.' + field

// A missing field uses the authorized source. An explicitly cleared field stays empty.
export function readPreferences(scope: string, source: Partial<Preferences> = {}): Preferences {
  const result = {} as Preferences
  for (const field of fields) {
    let values: unknown = source[field]
    try {
      const raw = localStorage.getItem(key(scope, field))
      if (raw !== null) {
        const saved: unknown = JSON.parse(raw)
        if (Array.isArray(saved)) values = saved
      }
    } catch { /* The other answers remain available. */ }
    result[field] = allowed(field, values)
  }
  return result
}

export function savePreference(scope: string, field: Field, values: string[]) {
  const valid = allowed(field, values)
  if (valid.length !== values.length) return false
  try {
    localStorage.setItem(key(scope, field), JSON.stringify(valid))
    return true
  } catch { return false }
}

const formatter = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Bucharest', year:'numeric', month:'2-digit', day:'2-digit' })
export const localDay = (now = Date.now()) => formatter.format(now)
export type Daily = { group?: string; size?: number }
function visitKey(scope: string, visit?: Visit | null) {
  return 'nibiru.passport.today.v1' + scope + (visit ? '.' + [visit.when, visit.from, visit.to].join('.') : '')
}

export function readToday(scope: string, visit?: Visit | null, now = Date.now()): Daily {
  try {
    const row = JSON.parse(localStorage.getItem(visitKey(scope, visit)) ?? 'null')
    if (row?.day === localDay(now)) return {
      group: allowed('group', [row.group])[0],
      size: Number.isInteger(row.size) && row.size >= 1 && row.size <= 6 ? row.size : undefined,
    }
  } catch { /* Missing visit data is optional. */ }
  return {}
}
export function endVisit(scope: string, visit: Visit | null) {
  try { localStorage.removeItem(visitKey(scope, visit)) } catch { /* Daily expiry still applies. */ }
}

export function saveToday(scope: string, visit: Visit | null, patch: Daily, now = Date.now()) {
  if (patch.group && !allowed('group', [patch.group]).length) return false
  if (patch.size !== undefined && (!Number.isInteger(patch.size) || patch.size < 1 || patch.size > 6)) return false
  try {
    localStorage.setItem(visitKey(scope, visit), JSON.stringify({ ...readToday(scope, visit, now), ...patch, day: localDay(now) }))
    return true
  } catch { return false }
}

export function visitGroup(visit: Visit | null) {
  return visit && { familie:'Familie cu copii', cuplu:'Cuplu', singur:'Solo adventurer', prieteni:'Prieteni' }[visit.group]
}

// Only explicit interests affect ranking. Eligibility and allocation stay in the Worker.
export function priorities(group: string | null | undefined, interests: string[], fallback: Series[] = []): Series[] {
  const first: Series[] = []
  if (group === 'Familie cu copii') first.push('secret')
  if (group === 'Cuplu') first.push('summer')
  if (interests.includes('Gaming & Arcade') || interests.includes('Sports & Karting')) first.push('beat')
  if (interests.includes('Street food')) first.push('taste')
  if (group === 'Solo adventurer') first.push('beat')
  return [...new Set([...first, ...fallback])].slice(0, 3)
}
