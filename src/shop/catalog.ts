import type { DemoPerson } from '../demo/people.ts'
import type { Progress } from '../passport/types.ts'

export type Item = {
  id: string
  name: string
  detail: string
  brand: string
  tone: string
  cost: number
  requires?: 'taste'
  minLevel?: number
  demoStock?: number
  tag?: string
} & ({ art: string; photo?: never } | { photo: string; art?: never })

// One demo edition. Never reuse an ID for a different benefit: purchases reference it in D1.
export const ITEMS: Item[] = [
  { id: 'bunzo-duo', name: 'Al doilea burger −50%', brand: 'BUNZO', cost: 60, tone: 'orange',
    detail: 'Big Bunzo și Bunzo Chicken la 34 lei împreună.', photo: 'shop-bunzo', demoStock: 24, tag: 'Popular' },
  { id: 'crispo', name: 'Extra Crunch −25%', brand: 'CRISPO', cost: 50, tone: 'orange',
    detail: '8 Crispy Strips și o porție de cartofi la 33 lei.', photo: 'shop-crispo', demoStock: 18 },
  { id: 'luno', name: 'A doua pizza −50%', brand: 'LUNO', cost: 90, tone: 'rose',
    detail: 'O Diavola și o Margherita la 58 lei împreună.', photo: 'shop-luno', demoStock: 9 },
  { id: 'marea', name: 'Calamari crispy −30%', brand: 'MAREA', cost: 70, tone: 'blue',
    detail: 'Porția Mediterranean Special la 34,30 lei.', photo: 'shop-marea', demoStock: 15 },
  { id: 'smoothie', name: 'Smoothie gratuit', brand: 'SOLIA', cost: 20, tone: 'green',
    detail: 'Primești un Tropical Smoothie gratuit la un Chicken Bowl de 42 lei.', photo: 'shop-solia', demoStock: 21 },
  { id: 'roata', name: 'Roata pentru doi', brand: 'NIBIRU', cost: 120, tone: 'blue', art: 'wheel',
    detail: 'O tură cu roata panoramică pentru două persoane, la apus.', demoStock: 30, tag: 'Experiență' },
  { id: 'arena', name: 'Fast-track Nibiru Arena', brand: 'NIBIRU', cost: 150, tone: 'violet',
    detail: 'Intri pe banda rapidă de la Nibiru Arena pentru o seară.', photo: 'loc-arena', demoStock: 6, tag: 'Experiență' },
  { id: 'tricou', name: 'Tricou NIBIRU 2027', brand: 'NIBIRU', cost: 180, tone: 'pink', art: 'shirt',
    detail: 'Ediție limitată. Ridică tricoul de la punctul de informații.', demoStock: 3, tag: 'Rar' },
  { id: 'vip5', name: 'Acces VIP Nibiru Arena', brand: 'Nivel 5', cost: 0, tone: 'violet', art: 'vip',
    detail: 'Ai ajuns la nivelul 5. Ai acces VIP pentru o seară în Nibiru Arena.', minLevel: 5 },
  { id: 'bunzo', name: '−50% la meniu', brand: 'BUNZO', cost: 0, tone: 'orange', art: 'bunzo',
    detail: 'Ai terminat Taste the World. Ai jumătate de preț la următorul meniu BUNZO din demo.', requires: 'taste' },
  { id: 'sticker', name: 'Abțibild NIBIRU', brand: 'Orbit 01', cost: 10, tone: 'violet', art: 'sticker',
    detail: 'Primul abțibild din colecția Orbit, de la punctul de informații.' },
  { id: 'fries', name: 'Cartofi gratuiți', brand: 'BUNZO', cost: 20, tone: 'orange', art: 'fries',
    detail: 'Primești o porție de cartofi la un burger.' },
  { id: 'ice', name: 'O cupă de înghețată', brand: 'Gelato', cost: 30, tone: 'rose', art: 'ice',
    detail: 'Îți alegi aroma la Gelato. Nu trebuie să cumperi altceva.' },
  { id: 'bracelet', name: 'Brățară de colecție', brand: 'NIBIRU Exclusive', cost: 30, tone: 'pink', art: 'bracelet',
    detail: 'Brățară textilă în ediție limitată, de la standul NIBIRU Exclusive.' },
  { id: 'game', name: 'Sesiune de gaming', brand: 'Gaming Café', cost: 80, tone: 'violet', art: 'game',
    detail: 'O sesiune pentru o persoană, în intervalele disponibile la Gaming Café.' },
  { id: 'family', name: 'Acces Hype Play', brand: 'Familie', cost: 100, tone: 'teal', art: 'family',
    detail: 'Acces la o sesiune pentru un copil, conform regulilor locației.' },
  { id: 'wheel', name: 'Roata panoramică', brand: 'Parc de distracții', cost: 100, tone: 'blue', art: 'wheel',
    detail: 'O tură pentru o persoană, în intervalele disponibile.' },
]

export function itemFor(id: string): Item | undefined {
  return ITEMS.find(item => item.id === id)
}

export function locked(progress: Pick<Progress, 'level' | 'stamps'>, item: Item) {
  return progress.level < (item.minLevel ?? 0)
    || !!item.requires && !progress.stamps.some(stamp => stamp.id === item.requires)
}

export function unclaimedGifts(progress: Progress) {
  return ITEMS.filter(item => !item.cost && !locked(progress, item) && !progress.purchases.some(p => p.id === item.id))
}

export function offersFor(demo: Pick<DemoPerson, 'restaurant' | 'kind'> | null) {
  const paid = ITEMS.filter(item => item.cost > 0)
  const featured = demo ? [
    paid.find(item => item.photo && item.brand === demo.restaurant),
    itemFor(({ familie: 'family', singur: 'tricou', cuplu: 'roata' })[demo.kind]),
  ].filter((item): item is Item => !!item) : []
  return { featured, others: paid.filter(item => !featured.includes(item)) }
}

// This timer illustrates the local week. It does not expire vouchers or reset stock.
export function weekCountdown(now: Date) {
  const monday = new Date(now)
  monday.setDate(now.getDate() + 7 - (now.getDay() + 6) % 7)
  monday.setHours(0, 0, 0, 0)
  const minutes = Math.ceil((monday.getTime() - now.getTime()) / 60_000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return Math.floor(minutes / 1440) + 'z ' + pad(Math.floor(minutes / 60) % 24) + 'h ' + pad(minutes % 60) + 'm'
}
