// Date fictive pentru demo. Prețuri și nume inventate.
export const festivals = [
  { id: 'galaxia', name: 'Galaxia Festival 2027', dates: '15 – 18 iulie 2027', price: 539, hue: 190 },
  { id: 'retrograde', name: 'RETROGRADE 2027', dates: '27 – 29 august 2027', price: 469, hue: 280 },
  { id: 'nebula', name: 'Nebula X Festival 2027', dates: '22 – 25 iulie 2027', price: 199, hue: 220 },
  { id: 'kpop', name: 'K-Pop Days 2027', dates: '6 – 8 august 2027', price: 439, hue: 330 },
  { id: 'rock', name: 'Rock Days 2027', dates: '31 iulie – 1 august 2027', price: 239, hue: 20 },
  { id: 'stardust', name: 'STARDUST 2027', dates: '13 – 15 august 2027', price: 239, hue: 40 },
]

export const beerEvents = [
  { id: 'b1', artist: 'Andrei Vâlcu', date: '24 iun.', hue: 35 },
  { id: 'b2', artist: 'Mara Dunel', date: '25 iun.', hue: 120 },
  { id: 'b3', artist: 'Radu Fulger', date: '28 iun.', hue: 200 },
  { id: 'b4', artist: 'Ioana Sava', date: '27 iun.', hue: 240 },
  { id: 'b5', artist: 'Tudor Mire', date: '1 iul.', hue: 15 },
  { id: 'b6', artist: 'Ana Coral', date: '2 iul.', hue: 260 },
]

export const actions = [
  { id: 'azi', color: 'yellow', icon: 'zap', title: 'Vin azi', text: 'Ia-ți pass-ul de Promenadă pentru azi și intri direct. Alegi ziua, plătești și gata.', cta: 'Ia-ți pass-ul' },
  { id: 'zile', color: 'blue', icon: 'calendar', title: 'Alege-ți zilele in care vrei sa vii', text: 'Pornești din calendar. Alegi zilele tale, vezi ce e disponibil și cumperi rapid.', cta: 'Descoperă' },
  { id: 'anyday', color: 'pink', icon: 'info', title: 'Bilete any-day. Cumperi acum, alegi datele după!', text: 'Vino pe Promenada, doar cu consumatie minima!', cta: 'Descoperă' },
  { id: 'fest', color: 'purple', icon: 'mic', title: 'Vezi festivalurile și evenimente', text: 'Pornești de la artiști. Vezi cine cântă, când, și cumperi bilete pentru concertul tău.', cta: 'Descoperă' },
] as const

export const locations = [
  { id: 'promenada', name: 'Promenada Nibiru', sub: 'Inima stațiunii Nibiru', hue: 100 },
  { id: 'beraria', name: 'Berăria Nibiru', sub: 'Berărie cu scenă live', hue: 210 },
  { id: 'hype', name: 'Hype Play', sub: 'Loc de joacă de 3500mp', hue: 190 },
  { id: 'parc', name: 'Parcul de distracții', sub: 'Adrenalină până dimineața', hue: 30 },
  { id: 'arena', name: 'Nibiru Arena', sub: 'Cel mai mare club de noapte din lume', hue: 300 },
  { id: 'fool', name: 'The Fool', sub: 'Stand-up comedy', hue: 350 },
  { id: 'muzeu', name: 'Muzeul Planetelor', sub: 'Fiecare planetă, o poveste', hue: 250, wide: true },
]

export const faqs = [
  'Când se deschide NIBIRU?',
  'Cum pot plăti în interiorul NIBIRU: cu brățară sau cu card bancar?',
  'Ce este NIBIRU?',
  'NIBIRU este festival sau stațiune?',
  'Care este diferența dintre Promenada NIBIRU și venue-uri?',
]
