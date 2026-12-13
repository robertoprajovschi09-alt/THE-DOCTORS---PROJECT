import type { Series } from '../passport/types.ts'

export type DemoPerson = {
  id: string
  name: string
  kind: 'familie' | 'singur' | 'cuplu'
  size: number
  restaurant: string
  answers: Record<'muzica' | 'artisti' | 'mancare' | 'atractii' | 'recompense' | 'spectacole', string[]>
  quests: Series[]
  planner: {
    from: string; to: string; time: string[]; budget: string[]; company: string[]
    avoid: string[]; wish: string[]; other: Record<string, string>
  }
  variant: 'Economic' | 'Echilibrat' | 'Descoperire' | null
  xp: number
  coins?: number
}

// The demo uses the same July dates as the 2027 event calendar.
export const PEOPLE: DemoPerson[] = [
  {
    id: 'familia_popescu',
    name: 'Familia Popescu',
    kind: 'familie',
    size: 4,
    restaurant: 'BUNZO',
    answers: {
      muzica: ['Pop', 'Muzică comercială'],
      artisti: ['Lunera', 'Mada'],
      mancare: ['Burgeri', 'Pizza'],
      atractii: ['Roata panoramică', 'Muzeul Planetelor'],
      recompense: ['Reduceri la mâncare', 'Experiențe gratuite'],
      spectacole: ['Spectacole de familie', 'Magie'],
    },
    quests: ['secret', 'summer', 'taste'],
    planner: {
      from: '2027-07-19',
      to: '2027-07-20',
      time: ['a'],
      budget: ['c'],
      company: ['b'],
      wish: ['a'],
      avoid: ['a', 'b'],
      other: {},
    },
    variant: 'Echilibrat',
    xp: 100,
    coins: 300,
  },
  {
    id: 'alex_explorer',
    name: 'Alex',
    kind: 'singur',
    size: 1,
    restaurant: 'CRISPO',
    answers: {
      muzica: ['House', 'Techno'],
      artisti: ['Dariox'],
      mancare: ['Street food', 'Crispy chicken'],
      atractii: ['Tiroliană', 'Baschet', 'Gaming'],
      recompense: ['Bilete', 'Merchandise'],
      spectacole: ['DJ Sets', 'Stand-up'],
    },
    quests: ['beat', 'secret', 'taste'],
    planner: {
      from: '2027-07-19',
      to: '2027-07-19',
      time: ['b'],
      budget: ['b'],
      company: ['a'],
      wish: ['b'],
      avoid: ['a'],
      other: {},
    },
    variant: null,
    xp: 0,
  },
  {
    id: 'maria_david',
    name: 'Maria și David',
    kind: 'cuplu',
    size: 2,
    restaurant: 'SOLIA',
    answers: {
      muzica: ['Pop', 'House'],
      artisti: ['Lunera'],
      mancare: ['Fresh bowls', 'Fructe de mare'],
      atractii: ['Roata panoramică', 'Zone foto'],
      recompense: ['Experiențe premium', 'Oferte pentru două persoane'],
      spectacole: ['Concerte', 'Spectacole live'],
    },
    quests: ['summer', 'taste', 'worlds'],
    planner: {
      from: '2027-07-19',
      to: '2027-07-21',
      time: ['b'],
      budget: ['c'],
      company: ['b'],
      wish: ['c'],
      avoid: ['c'],
      other: {},
    },
    variant: 'Descoperire',
    xp: 600,
  },
]

export const personFor = (id: unknown) => PEOPLE.find(person => person.id === id) ?? null

export const primaryDemo = personFor('familia_popescu')!
// Start this rehearsal with clean progress on existing devices, without deleting past sessions.
// Keep the public profile ID stable for QR codes and dispatcher preferences.
export const demoScope = (id: string) => id === primaryDemo.id ? id + '.v2' : id

// Fictitious account results, independent of the three preplanned visit demos.
// These are pre-existing balances, never grants for issuing a passport.
export const passportExamples = [
  { id: 'mara', name: 'Mara', xp: 250, coins: 20, confirmedSize: 2 },
  { id: 'daria', name: 'Daria', xp: 0, coins: 0, confirmedSize: undefined },
]
export const passportExample = (id: unknown) => passportExamples.find(p => p.id === id) ?? null
