// One demo edition. Each offer may be reserved once per passport, including after use.
export const ITEMS = [
  { id: 'bunzo', name: '−50% la meniu', brand: 'BUNZO', cost: 0, tone: 'orange', art: 'bunzo',
    detail: 'Ai terminat Taste the World. Ai jumătate de preț la următorul meniu BUNZO din demo.', requires: 'taste' },
  { id: 'sticker', name: 'Abțibild NIBIRU', brand: 'Orbit 01', cost: 10, tone: 'violet', art: 'sticker',
    detail: 'Primul abțibild din colecția Orbit, de la punctul de informații.' },
  { id: 'smoothie', name: 'Smoothie gratuit', brand: 'SOLIA', cost: 20, tone: 'green', art: 'smoothie',
    detail: 'Primești un Tropical Smoothie la un Chicken Bowl.' },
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
] satisfies Item[]

export type Item = {
  id: string
  name: string
  detail: string
  brand: string
  tone: string
  art: string
  cost: number
  requires?: 'taste'
}

export function itemFor(id: string): Item | undefined {
  return ITEMS.find(item => item.id === id)
}
