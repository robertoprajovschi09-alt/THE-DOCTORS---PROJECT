// Date fictive pentru demo. Prețuri inventate.
// Imagini (public/media): afișele festivalurilor și ale artiștilor și oferta Bunzo sunt de la echipă;
// pozele locațiilor sunt de pe nibiru.net, folosite doar în demo.
export const festivals = [
  { id: 'galaxia', name: 'Galaxia Festival 2027', dates: '15 – 18 iulie 2027', price: 539, hue: 190, img: '/media/fest-galaxia.webp' },
  { id: 'retrograde', name: 'RETROGRADE 2027', dates: '27 – 29 august 2027', price: 469, hue: 280, img: '/media/fest-retrograde.webp' },
  { id: 'nebula', name: 'Nebula X Festival 2027', dates: '22 – 25 iulie 2027', price: 199, hue: 220, img: '/media/fest-nebula.webp' },
  { id: 'kpop', name: 'K-Pop Days 2027', dates: '6 – 8 august 2027', price: 439, hue: 330, img: '/media/fest-kpop.webp' },
  { id: 'rock', name: 'Rock Days 2027', dates: '31 iulie – 1 august 2027', price: 239, hue: 20, img: '/media/fest-rock.webp' },
  { id: 'stardust', name: 'STARDUST 2027', dates: '13 – 15 august 2027', price: 239, hue: 40, img: '/media/fest-stardust.webp' },
]

export const beerEvents = [
  { id: 'b1', artist: 'Kayro', date: '18 iul.', hue: 35, img: '/media/artist-kayro.webp' },
  { id: 'b2', artist: 'Dariox', date: '19 iul.', hue: 120, img: '/media/artist-dariox.webp' },
  { id: 'b3', artist: 'Mada', date: '20 iul.', hue: 200, img: '/media/artist-mada.webp' },
  { id: 'b4', artist: 'Lunera', date: '20 iul.', hue: 240, img: '/media/artist-lunera.webp' },
  { id: 'b5', artist: 'Nova D.', date: '21 iul.', hue: 15, img: '/media/artist-nova-d.webp' },
  { id: 'b6', artist: 'The Midnights', date: '28 aug.', hue: 260, img: '/media/artist-the-midnights.webp' },
]

export const actions = [
  { id: 'azi', color: 'yellow', icon: 'zap', title: 'Vin azi', text: 'Descoperă Promenada Nibiru și alege de unde începi plimbarea.', cta: 'Vezi Promenada' },
  { id: 'zile', color: 'blue', icon: 'calendar', title: 'Alege-ți zilele în care vrei să vii', text: 'Pornești din calendar. Alegi zilele tale, vezi ce e disponibil și cumperi rapid.', cta: 'Descoperă' },
  { id: 'anyday', color: 'pink', icon: 'info', title: 'Promenada în orice zi', text: 'Descoperă zona de plimbare și activitățile de pe Promenadă.', cta: 'Descoperă' },
  { id: 'fest', color: 'purple', icon: 'mic', title: 'Vezi festivalurile și evenimentele', text: 'Pornești de la artiști. Vezi cine cântă, când, și cumperi bilete pentru concertul tău.', cta: 'Descoperă' },
] as const

export const locations = [
  { id: 'promenada', name: 'Promenada Nibiru', sub: 'Inima stațiunii Nibiru', hue: 100, img: '/media/loc-promenada.webp' },
  { id: 'beraria', name: 'Berăria Nibiru', sub: 'Berărie cu scenă live', hue: 210, img: '/media/loc-beraria.webp' },
  { id: 'hype', name: 'Hype Play', sub: 'Loc de joacă de 3500mp', hue: 190, img: '/media/loc-hype.webp' },
  { id: 'parc', name: 'Parcul de distracții', sub: 'Adrenalină până dimineața', hue: 30, img: '/media/loc-parc.webp' },
  { id: 'arena', name: 'Nibiru Arena', sub: 'Cel mai mare club de noapte din lume', hue: 300, img: '/media/loc-arena.webp' },
  { id: 'fool', name: 'The Fool', sub: 'Stand-up comedy', hue: 350, img: '/media/loc-fool.jpg' },
  { id: 'muzeu', name: 'Muzeul Planetelor', sub: 'Fiecare planetă, o poveste', hue: 250, wide: true, img: '/media/loc-muzeu.webp' },
]

export const faqs = [
  'Când se deschide NIBIRU?',
  'Cum pot plăti în interiorul NIBIRU: cu brățară sau cu card bancar?',
  'Ce este NIBIRU?',
  'NIBIRU este festival sau stațiune?',
  'Care este diferența dintre Promenada NIBIRU și venue-uri?',
]
