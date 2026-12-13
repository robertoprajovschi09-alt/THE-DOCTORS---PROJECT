import { QUEST_XP } from '../passport/rules.ts'
import type { Series } from '../passport/types.ts'
export type { Series } from '../passport/types.ts'
export type Accent = 'pink' | 'yellow' | 'blue' | 'purple'
export type Quest = { id: Series; title: string; tag: string; color: Accent; xp: number; level: number; text: string; cost: string; duration: string; total: number }
export type Station = { id: string; quest: Series; step: string; name: string; zone: string; code?: string; clue: string; hint: string; walk: number; cost: string }
export type Win = { quest: Quest; fromXp: number; toXp: number; earnedAt: string; station?: string }
export const completionDate = (time: string, en = false) => new Date(time).toLocaleDateString(en ? 'en-GB' : 'ro-RO', {
  timeZone: 'Europe/Bucharest', day: '2-digit', month: '2-digit', year: '2-digit',
})

export const QUESTS: Quest[] = [
  { id: 'summer', title: 'Summer Dump', tag: 'Fotografie', color: 'pink', level: 1, total: 3, xp: QUEST_XP.summer,
    text: 'Descoperă trei locuri de fotografiat. Verifică fotografia la fiecare oprire, apoi scanează codul. La final poți crea un colaj.', cost: 'Gratuit', duration: '15 min' },
  { id: 'secret', title: 'Secret Planet', tag: 'Ghicitori', color: 'purple', level: 2, total: 3, xp: QUEST_XP.secret,
    text: 'O planetă a dispărut din universul NIBIRU. Rezolvă ghicitorile și fotografiază o planetă la muzeu. Scanează codul la fiecare oprire.', cost: 'Gratuit', duration: '20 min' },
  { id: 'beat', title: 'Beat the Game', tag: 'Provocare', color: 'blue', level: 3, total: 1, xp: QUEST_XP.beat,
    text: 'Alege una dintre cele cinci provocări. Participă și cere operatorului codul de finalizare.', cost: '0–45 lei', duration: '10–30 min' },
  { id: 'taste', title: 'Taste the World', tag: 'Gastronomie', color: 'yellow', level: 4, total: 3, xp: QUEST_XP.taste,
    text: 'Încearcă street food, o băutură fără alcool și un desert. Verifică poza fiecărui produs și codul de la casă pentru oferta BUNZO din Weekly Shop.', cost: '3 achiziții', duration: '30–60 min' },
  { id: 'worlds', title: '3 Days, 3 Worlds', tag: 'Fidelitate', color: 'pink', level: 5, total: 3, xp: QUEST_XP.worlds,
    text: 'Mâncare, aventură și spectacol în trei zile diferite, în orice ordine. Experiențele eligibile se salvează automat pentru Golden Ticket.', cost: 'În funcție de activități', duration: '3 zile' },
]

// Synthetic destinations and travel times for the Hackstage site plan.
export const ZONES = [
  ['south', 'Promenada Sud', 22, 30], ['beach', 'Sunset Spot', 29, 22], ['neon', 'Neon Universe', 36, 20],
  ['wheel', 'Roata panoramică', 62, 30], ['museum', 'Muzeul Planetelor', 25, 30], ['solia', 'SOLIA', 40, 20],
  ['court', 'Terenul de baschet', 46, 15], ['padel', 'Padel', 74, 12], ['rink', 'Roller Rink', 33, 25],
  ['gaming', 'Gaming Café', 34, 20], ['zip', 'Tiroliană', 57, 14], ['bunzo', 'BUNZO', 75, 20],
  ['crispo', 'CRISPO', 42, 20], ['luno', 'LUNO', 18, 30], ['marea', 'MAREA', 39, 20],
  ['stage', 'Center Stage', 77, 80],
].map(([id,name,occupancy,capacity]) => ({ id: String(id), name: String(name), occupancy: Number(occupancy), capacity: Number(capacity) }))

const fixed = (quest: 'summer' | 'secret', id: string, name: string, zone: string, code: string, clue: string, hint: string, walk: number): Station =>
  ({ id, quest, name, step: id, zone, code, clue, hint, walk, cost: 'Gratuit' })
const game = (id: string, name: string, zone: string, clue: string, walk: number, cost: string): Station =>
  ({ id, quest: 'beat', step: 'play', name, zone, clue, walk, cost, hint: 'La final, cere operatorului codul unic pentru proba ta.' })
const food = (id: string, step: string, zone: string, name: string, cost: string, walk: number): Station =>
  ({ id, quest: 'taste', step, zone, name: zone.toUpperCase() + ' · ' + name, clue: 'Comandă ' + name.toLowerCase() + ' la ' + zone.toUpperCase() + '. Fotografiază produsul și păstrează codul de la casă.', hint: 'Codul de pe meniu nu validează o cumpărătură.', cost, walk })
export const STATIONS: Station[] = [
  fixed('summer','planet','The Planet','south','PLANETA27','Par o planetă, dar sunt la doi pași de tine, printre decoruri.','Caută globul de pe Promenada Sud și scanează afișul de lângă el.',4),
  fixed('summer','sunset','Sunset Spot','beach','APUS27','Am marea în spate și luminile în față. Unde prinzi cel mai frumos apus?','Găsește rama de fotografii orientată spre mare.',6),
  fixed('summer','neon','Neon Universe','neon','NEON27','Ziua sunt cuminte, dar noaptea strălucesc în toate culorile.','Caută tunelul cu arcuri de neon.',3),
  fixed('secret','wheel','Roata panoramică','wheel','ORBITA27','Mă învârt fără să plec, te ridic fără să zbor și îți arăt întregul NIBIRU de sus. Ce sunt?','Caută afișul de la intrarea în roată. Nu trebuie să cumperi o tură.',5),
  fixed('secret','museum','Muzeul Planetelor','museum','COSMOS27','Am universul în interior, dar nu trebuie să pleci de pe Pământ pentru a mă vizita.','Privește la intrarea în Muzeul Planetelor. Afișul este în exterior.',4),
  fixed('secret','brand','Standul SOLIA','solia','SOLAR27','Aici vara are gust de fructe. Găsește soarele ascuns în numele standului.','La standul SOLIA, caută codul de explorare lângă siglă. Fără cumpărături.',5),
  game('basket','Triple Shot','court','Înscrie trei coșuri sau participă la proba adaptată.',5,'Gratuit'),
  game('padel','Padel Challenge','padel','Joacă un mini-meci sau o sesiune de inițiere.',7,'35 lei'),
  game('roller','Roller Experience','rink','Participă la o sesiune de role în ritmul tău.',6,'25 lei'),
  game('gaming','Game On','gaming','Finalizează o provocare la Gaming Café sau VR.',4,'15 lei'),
  game('zip','Sky Rider','zip','Parcurge tiroliana. Scanează numai la final, după ce ai ieșit din zona de siguranță.',8,'45 lei'),
  food('burger','street','bunzo','Burger','32 lei',3), food('chicken','street','crispo','Crispy chicken','28 lei',4),
  food('pizza','street','luno','Pizza','25 lei',4), food('smoothie','drink','solia','Smoothie','18 lei',5),
  food('lemonade','drink','marea','Limonadă','14 lei',3), food('fresh','drink','luno','Fresh','15 lei',4),
  food('gelato','sweet','marea','Înghețată','12 lei',3), food('waffle','sweet','bunzo','Bubble waffle','22 lei',3),
  food('cake','sweet','luno','Cheesecake','20 lei',4),
  { id: 'show', step: 'show', quest: 'worlds', zone: 'stage', name: 'Spectacol · Center Stage', clue: 'Participă la spectacol și scanează codul de la echipă.', hint: 'Cere codul de acces după intrare.', cost: 'Acces cu bilet', walk: 6 },
]
export const byId = (id: string) => QUESTS.find(q => q.id === id)
export const byStation = (id: string) => STATIONS.find(s => s.id === id)

// These codes are confined to the three fictional accounts and identify one stop.
const demoKeys = new Map([
  ['familia_popescu','FAM'], ['alex_explorer','ALEX'], ['maria_david','DUO'],
])
export function demoFinishCode(profile:string, point:Station) {
  const key=demoKeys.get(profile)
  if (!key || !['summer','secret','beat'].includes(point.quest)) return
  return 'DEMO-'+key+'-'+point.id.toUpperCase()
}
