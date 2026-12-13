import { identity, scopedKey } from '../demo/session.ts'
import { useSyncExternalStore } from 'react'

// Preferințe locale (temă, limbă, profil demo), salvate în localStorage.
export type Prefs = {
  theme: 'light' | 'dark'
  lang: 'ro' | 'en'
  name: string
  email: string
}

const KEY = scopedKey('nibiru.prefs')
const DEFAULTS: Prefs = { theme: 'dark', lang: 'ro', name: identity?.name ?? 'Profil personal', email: (identity?.id ?? 'demo') + '@nibiru.test' }

function load(): Prefs {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return {
      lang: data.lang === 'en' ? 'en' : 'ro',
      theme: data.theme === 'light' ? 'light' : 'dark',
      name: typeof data.name === 'string' && data.name !== 'Vizitator Demo' && data.name.trim() ? data.name.slice(0, 40) : DEFAULTS.name,
      email: typeof data.email === 'string' ? data.email.slice(0, 60) : DEFAULTS.email,
    }
  } catch {
    return DEFAULTS
  }
}

let state = load()
const listeners = new Set<() => void>()
const apply = () => {
  document.documentElement.dataset.theme = state.theme
  document.documentElement.lang = state.lang
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', state.theme === 'dark' ? '#000000' : '#ffffff')
}
apply()

export function setPrefs(patch: Partial<Prefs>) {
  state = { ...state, ...patch }
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* sesiune fără stocare */ }
  apply()
  listeners.forEach(l => l())
}

export function resetPrefs() {
  try { localStorage.removeItem(KEY) } catch { /* sesiune fără stocare */ }
  state = DEFAULTS
  apply()
  listeners.forEach(l => l())
}

export function usePrefs() {
  return useSyncExternalStore(
    l => (listeners.add(l), () => listeners.delete(l)),
    () => state,
  )
}

// Texte pentru bara de jos și profil. Home rămâne în română (conținut demo).
const strings = {
  ro: {
    home: 'Acasă', tickets: 'Bilete', quests: 'Quests', map: 'Locații', calendar: 'Calendar', profile: 'Profil',
    passport: 'Pașaportul meu', account: 'Contul meu', active: 'Activ', noTicket: 'Nu ai niciun bilet activ',
    noTicketText: 'Explorează evenimentele NIBIRU și cumpără primul tău bilet.', explore: 'Explorează evenimente',
    secTickets: 'Bilete și comenzi', myTickets: 'Biletele mele', orders: 'Comenzi și facturi', rates: 'Ratele mele', vouchers: 'Vouchere',
    secAccount: 'Cont', myData: 'Datele mele', security: 'Securitate',
    secPrefs: 'Preferințe', notifications: 'Notificări', location: 'Locație', theme: 'Aspect', language: 'Limbă',
    secHelp: 'Ajutor', faq: 'Întrebări frecvente', about: 'Despre Nibiru', rules: 'Regulament oficial', parental: 'Acord parental',
    contact: 'Contactează-ne', report: 'Raportează o problemă',
    privacy: 'Politica de confidențialitate', campaigns: 'Regulamente campanii', terms: 'Termeni și condiții', cookies: 'Politica cookies',
    logout: 'Deconectează-te', save: 'Salvează', cancel: 'Renunță', name: 'Nume', email: 'Email', back: 'Înapoi',
    soon: 'Această secțiune este simulată în demo.', edit: 'Editează profilul',
  },
  en: {
    home: 'Home', tickets: 'Tickets', quests: 'Quests', map: 'Places', calendar: 'Calendar', profile: 'Profile',
    passport: 'My passport', account: 'My account', active: 'Active', noTicket: 'You have no active ticket',
    noTicketText: 'Explore NIBIRU events and buy your first ticket.', explore: 'Explore events',
    secTickets: 'Tickets and orders', myTickets: 'My tickets', orders: 'Orders and invoices', rates: 'My instalments', vouchers: 'Vouchers',
    secAccount: 'Account', myData: 'My details', security: 'Security',
    secPrefs: 'Preferences', notifications: 'Notifications', location: 'Location', theme: 'Appearance', language: 'Language',
    secHelp: 'Help', faq: 'FAQ', about: 'About Nibiru', rules: 'Official rules', parental: 'Parental consent',
    contact: 'Contact us', report: 'Report a problem',
    privacy: 'Privacy policy', campaigns: 'Campaign rules', terms: 'Terms and conditions', cookies: 'Cookie policy',
    logout: 'Log out', save: 'Save', cancel: 'Cancel', name: 'Name', email: 'Email', back: 'Back',
    soon: 'This section is simulated in the demo.', edit: 'Edit profile',
  },
}
export type StringKey = keyof typeof strings.ro

export function useT() {
  const { lang } = usePrefs()
  return (k: StringKey) => strings[lang][k]
}
