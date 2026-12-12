import {
  AudioLines, BusFront, Camera, CarFront, Cherry, CircleDot, Drama, FerrisWheel,
  Flag, Footprints, Gamepad2, Hamburger, IceCreamCone, LogIn, MicVocal, Music2,
  Orbit, Pizza, Popcorn, Rocket, RollerCoaster, Sparkles, Sunset, Tent, TrainFront, TramFront,
  Utensils, Volleyball, Toilet, DoorOpen, Goal, type LucideIcon,
} from 'lucide-react'
import { STATIONS, QUESTS } from '../adventures/quests.ts'

export const GROUPS = {
  venue: { title: 'Scene', color: '#7624ad', Icon: Music2 },
  food: { title: 'Mâncare', color: '#d51b6a', Icon: Utensils },
  play: { title: 'Activități', color: '#4155cc', Icon: Gamepad2 },
  photo: { title: 'Foto', color: '#127569', Icon: Camera },
  service: { title: 'Acces', color: '#28415c', Icon: Flag },
}
export type Group = keyof typeof GROUPS
export type Place = {
  id: string
  title: string
  short: string
  group: Group
  Icon: LucideIcon
  info: string
  page?: string
  tags?: string
}
function place(id: string, title: string, group: Group, Icon: LucideIcon, info: string, short = title, page?: string, tags?: string): Place {
  return { id, title, group, Icon, info, short, page, tags }
}
// Display order also determines the priority of labels when the view is crowded.
export const PLACES = [
  place('arena', 'Nibiru Arena', 'venue', AudioLines, 'Festivaluri și concerte pe scena de sud.', 'Nibiru Arena', 'arena'),
  place('museum', 'Muzeul Planetelor', 'play', Orbit, 'Caută intrarea din parcul cu planete.', 'Muzeul Planetelor', 'muzeu'),
  place('stage', 'Center Stage', 'venue', MicVocal, 'Scena dinspre mare. După intrare, cere codul de participare.', 'Center Stage', undefined, 'central stage spectacol'),
  place('parc', 'Parcul de distracții', 'play', RollerCoaster, 'Atracții și carusele lângă intrarea de vest.', 'Parc de distracții', 'parc'),
  place('promenada', 'Promenada Nibiru', 'play', Footprints, 'Scanează QR-ul de activare la The Planet, SOLIA sau Neon Universe.', 'Promenada', 'promenada'),
  place('bunzo', 'BUNZO', 'food', Hamburger, 'Burgeri și bubble waffles pe aleea de nord.'),
  place('hype', 'Hype Play', 'play', Rocket, 'Spațiu de joacă lângă intrarea dinspre mare.', 'Hype Play', 'hype', 'familie copii'),
  place('beraria', 'Berăria Nibiru', 'venue', Music2, 'Concerte live lângă intrarea de vest.', 'Berăria', 'beraria'),
  place('beach', 'Sunset Spot', 'photo', Sunset, 'Punctul foto de lângă mare, pe latura estică.'),
  place('solia', 'SOLIA', 'food', Cherry, 'Smoothie-uri, un indiciu și un ecran QR de pornire pentru Quests.'),
  place('wheel', 'Roata panoramică', 'play', FerrisWheel, 'Afișul de la intrare poate fi scanat gratuit.', 'Roata'),
  place('luno', 'LUNO', 'food', Pizza, 'Pizza, fresh și cheesecake la capătul aleii cu terase.'),
  place('south', 'The Planet', 'photo', Orbit, 'Globul colorat de pe Promenada Sud. Ecran QR de pornire pentru Quests.', 'The Planet', undefined, 'promenada sud'),
  place('fool', 'The Fool', 'venue', Drama, 'Stand-up comedy lângă grădina centrală.', 'The Fool', 'fool'),
  place('gaming', 'Gaming Café', 'play', Gamepad2, 'Jocuri și experiențe VR în zona de est.'),
  place('neon', 'Neon Universe', 'photo', Sparkles, 'Tunelul de lumini din apropierea Arenei. Ecran QR de pornire pentru Quests.'),
  place('crispo', 'CRISPO', 'food', Popcorn, 'Pui crocant pe aleea de nord.'),
  place('marea', 'MAREA', 'food', IceCreamCone, 'Limonadă și înghețată lângă terase.'),
  place('rink', 'Roller Rink', 'play', CircleDot, 'Patinoar cu role în partea de vest.', 'Roller Rink', undefined, 'role'),
  place('court', 'Terenul de baschet', 'play', Volleyball, 'Încearcă trei aruncări la coș sau o probă adaptată.', 'Baschet'),
  place('padel', 'Padel', 'play', Goal, 'Terenul de lângă baschet.', 'Padel', 'padel'),
  place('zip', 'Tiroliană', 'play', TramFront, 'Scanează la final, după ce ieși din zona de siguranță.'),
  place('gateWest', 'Intrarea de vest', 'service', LogIn, 'Acces dinspre parcare și gară.', 'Intrare vest', undefined, 'poarta acces'),
  place('gateEast', 'Intrarea de est', 'service', DoorOpen, 'Acces dinspre mare și strada Henri Coandă.', 'Intrare est', undefined, 'poarta acces'),
  place('station', 'Gara Costinești', 'service', TrainFront, 'Peronul de lângă intrarea de vest.', 'Gară', undefined, 'tren'),
  place('parking', 'Parcare', 'service', CarFront, 'Acces auto dinspre DN 39.'),
  place('bus', 'Stație de autobuz', 'service', BusFront, 'Lângă parcare și heliport.', 'Autobuz'),
  place('camping', 'Camping', 'service', Tent, 'Zona de corturi din nord.'),
  ...['West', 'North', 'South'].map((side, i) => place('wc' + side, 'Toalete · ' + ['Vest', 'Nord', 'Sud'][i], 'service', Toilet, ['Lângă Berăria Nibiru.', 'Pe aleea de nord.', 'Lângă Hype Play.'][i], 'WC', undefined, 'wc grup sanitar')),
]
export const findPlace = (id: string | null) => PLACES.find(p => p.id === id)
export const stationsFor = (id: string) => STATIONS.filter(s => s.zone === id)
export const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
export function keywords(p: Place) {
  return normalize([p.title, p.short, p.tags, GROUPS[p.group].title, ...stationsFor(p.id).flatMap(s =>
    [s.name, QUESTS.find(q => q.id === s.quest)?.title])].join(' '))
}
