import { QUEST_XP, levelOf, type QuestId } from '../passport/rules.ts'
import type { Stamp } from '../passport/progress.ts'
export { levelOf, XP_PER_LEVEL } from '../passport/rules.ts'

// Cele 5 misiuni din demo (context proiect, secțiunea 6). Locurile și parolele sunt fictive.
export type Accent = 'pink' | 'yellow' | 'blue' | 'purple'
export type Quest = {
  id: Exclude<QuestId, 'promenada'>
  kind: 'qr' | 'text' | 'gps' | 'cod' | 'alegere'
  tag: string
  title: string
  text: string
  place: string
  zone: string
  why: string
  xp: number
  color: Accent
  stamp: string
  sponsor?: { name: string; offer: string }
  options?: string[]
}

export const QUESTS: Quest[] = [
  {
    id: 'luno', kind: 'qr', tag: 'Scanează', color: 'pink', stamp: 'Luno',
    title: 'Limonada de la capătul Promenadei',
    text: 'Mergi la Luno Bistro, în capătul sudic al Promenadei, și scanează codul QR de pe bar.',
    place: 'Luno Bistro', zone: 'Promenada Sud', why: 'Zonă liniștită acum · 4 min pe jos',
    xp: QUEST_XP.luno,
    sponsor: { name: 'Luno Bistro', offer: '-20% la limonade, doar azi' },
  },
  {
    id: 'roata', kind: 'text', tag: 'Ghicitoare', color: 'yellow', stamp: 'Roata',
    title: 'Ghicitoarea de deasupra festivalului',
    text: 'Mă învârt fără să plec, te urc fără să zbori și-ți arăt tot NIBIRU de sus. Ce sunt?',
    place: 'Parcul de distracții', zone: 'Parc', why: 'Descoperă zona de distracții de la înălțime',
    xp: QUEST_XP.roata,
  },
  {
    id: 'hype', kind: 'gps', tag: 'Check-in', color: 'blue', stamp: 'Hype Play',
    title: 'Fii în Hype Play înainte de 20:00',
    text: 'Ajungi în zona Hype Play înainte să înceapă concertul. În demo, simulează traseul până la intrare.',
    place: 'Hype Play', zone: 'Hype Play', why: 'Concert la 20:00 · zonă pe jumătate goală',
    xp: QUEST_XP.hype,
  },
  {
    id: 'parola', kind: 'cod', tag: 'Parola zilei', color: 'purple', stamp: 'Berăria',
    title: 'Parola barmanului',
    text: 'Cere-i barmanului de la Berăria Nibiru parola zilei și scrie-o aici.',
    place: 'Berăria Nibiru', zone: 'Berăria', why: 'Scena live începe în 30 de minute',
    xp: QUEST_XP.parola,
  },
  {
    id: 'quiz', kind: 'alegere', tag: 'Quiz', color: 'pink', stamp: 'Arena',
    title: 'Quiz rapid despre NIBIRU',
    text: 'Cum se numește clubul de noapte din NIBIRU care se laudă că e cel mai mare din lume?',
    place: 'De oriunde', zone: 'Oriunde', why: 'Se face din loc, în 10 secunde',
    xp: QUEST_XP.quiz, options: ['Hype Play', 'Nibiru Arena', 'The Fool'],
  },
]

const REWARDS = ['Limonadă gratis la Luno', 'Tură gratis cu roata panoramică', 'Intrare gratis la Hype Play', 'Shot de espresso la Berărie']
export const rewardsFor = (level: number) => REWARDS.slice(0, Math.max(0, level - 1))
export const byId = (id: string | null) => QUESTS.find(q => q.id === id) ?? null

// Browsers only remember the current screen. All earned progress comes from D1.
export type View = { inNibiru: boolean; skipped: string[]; active: string | null; offer: string | null }
export const viewKey = 'nibiru.adventures.view'
export const startView: View = { inNibiru: false, skipped: [], offer: null, active: null }
export function loadView(): View {
  try {
    const saved = JSON.parse(localStorage.getItem(viewKey) ?? 'null')
    if (saved?.inNibiru === true) return {
      inNibiru: true,
      skipped: QUESTS.filter(q => Array.isArray(saved.skipped) && saved.skipped.includes(q.id)).map(q => q.id),
      active: byId(saved.active)?.id ?? null,
      offer: byId(saved.offer)?.id ?? null,
    }
  } catch { /* View state is optional. */ }
  return startView
}

export function nextQuest(p: { done: string[]; skipped: string[] }) {
  const open = QUESTS.filter(q => !p.done.includes(q.id))
  return open.find(q => !p.skipped.includes(q.id)) ?? open[0] ?? null
}

export function victory(quest: Quest, toXp: number, earnedAt: Stamp['earnedAt']) {
  const fromXp = toXp - quest.xp
  const levelUp = levelOf(toXp) > levelOf(fromXp)
  const reward = levelUp ? REWARDS[levelOf(toXp) - 2] : null
  return { quest, fromXp, toXp, levelUp, reward, earnedAt }
}
export type Win = ReturnType<typeof victory>
export const stampDate = (time: string) => new Date(time).toLocaleDateString('ro-RO', {
  timeZone: 'Europe/Bucharest', day: '2-digit', month: '2-digit', year: '2-digit',
})
