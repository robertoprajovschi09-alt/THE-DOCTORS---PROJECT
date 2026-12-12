import { useSyncExternalStore } from 'react'

// Preferințe locale (temă, limbă, profil demo), salvate în localStorage.
export type Prefs = {
  theme: 'light' | 'dark'
  lang: 'ro' | 'en'
  name: string
  email: string
}

const KEY = 'nibiru.prefs'
const DEFAULTS: Prefs = { theme: 'dark', lang: 'ro', name: 'Vizitator Demo', email: 'demo@nibiru.test' }

function load(): Prefs {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return DEFAULTS
  }
}

let state = load()
const listeners = new Set<() => void>()
const apply = () => {
  document.documentElement.dataset.theme = state.theme
  document.documentElement.lang = state.lang
}
apply()

export function setPrefs(patch: Partial<Prefs>) {
  state = { ...state, ...patch }
  localStorage.setItem(KEY, JSON.stringify(state))
  apply()
  listeners.forEach(l => l())
}

export function resetPrefs() {
  localStorage.removeItem(KEY)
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
    home: 'Acasă', tickets: 'Bilete', map: 'Locații', calendar: 'Calendar', profile: 'Profil',
    account: 'Contul meu', active: 'Activ', noTicket: 'Nu ai niciun bilet activ',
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
    home: 'Home', tickets: 'Tickets', map: 'Places', calendar: 'Calendar', profile: 'Profile',
    account: 'My account', active: 'Active', noTicket: 'You have no active ticket',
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
