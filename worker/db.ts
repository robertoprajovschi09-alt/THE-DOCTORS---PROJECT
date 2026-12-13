import type { DemoPerson } from '../src/demo/people.ts'
import { shopSchema } from './shop.ts'

// Additive, replay-safe rollout. Public Workers Builds doesn't run the local D1 CLI.
// Keep the original quest_claims table untouched, including pre-catalog rewards.
const schema = [
  `CREATE TABLE IF NOT EXISTS quest_claims (
    passport_hash TEXT NOT NULL, quest_id TEXT NOT NULL,
    xp INTEGER NOT NULL CHECK(xp>0), coins INTEGER NOT NULL CHECK(coins>=0),
    earned_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
    PRIMARY KEY (passport_hash,quest_id))`,
  `CREATE TABLE IF NOT EXISTS quest_rooms (host TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE)`,
  `CREATE TABLE IF NOT EXISTS quest_guests (visitor TEXT PRIMARY KEY, room TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS quest_limits (
    room TEXT NOT NULL, zone TEXT NOT NULL, occupancy INTEGER NOT NULL CHECK(occupancy BETWEEN 0 AND 100),
    PRIMARY KEY (room,zone))`,
  `CREATE TABLE IF NOT EXISTS quest_closed (
    room TEXT NOT NULL, zone TEXT NOT NULL, PRIMARY KEY (room,zone))`,
  `CREATE TABLE IF NOT EXISTS quest_offers (
    key TEXT PRIMARY KEY, visitor TEXT NOT NULL, room TEXT NOT NULL, zone TEXT NOT NULL,
    series TEXT NOT NULL, station TEXT NOT NULL, size INTEGER NOT NULL CHECK(size BETWEEN 1 AND 6),
    created INTEGER NOT NULL, expires INTEGER NOT NULL, accepted INTEGER NOT NULL DEFAULT 0, closed TEXT)`,
  'CREATE INDEX IF NOT EXISTS offer_guest ON quest_offers(visitor,closed,expires)',
  'CREATE INDEX IF NOT EXISTS offer_slots ON quest_offers(room,zone,closed,expires)',
  `CREATE TABLE IF NOT EXISTS quest_proofs (
    offer_key TEXT NOT NULL, kind TEXT NOT NULL, PRIMARY KEY (offer_key,kind))`,
  `CREATE TABLE IF NOT EXISTS quest_codes (
    code TEXT PRIMARY KEY, host TEXT NOT NULL, station TEXT NOT NULL, expires INTEGER NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS code_time ON quest_codes(expires)',
  `CREATE TABLE IF NOT EXISTS quest_visits (
    receipt TEXT PRIMARY KEY, visitor TEXT NOT NULL, room TEXT NOT NULL, zone TEXT NOT NULL,
    series TEXT NOT NULL, step TEXT NOT NULL, station TEXT NOT NULL, world TEXT,
    day TEXT NOT NULL, earned_at TEXT NOT NULL, token TEXT UNIQUE, simulated INTEGER NOT NULL DEFAULT 0,
    UNIQUE(visitor, series, step, day))`,
  'CREATE INDEX IF NOT EXISTS visit_world ON quest_visits(visitor,world,day)',
  'CREATE INDEX IF NOT EXISTS visit_counts ON quest_visits(room,zone)',
  `CREATE TABLE IF NOT EXISTS quest_screens (
    zone TEXT NOT NULL, slot INTEGER NOT NULL, code TEXT NOT NULL UNIQUE,
    PRIMARY KEY (zone,slot))`,
  `CREATE TABLE IF NOT EXISTS quest_presence (
    visitor TEXT PRIMARY KEY, day TEXT NOT NULL, seen INTEGER NOT NULL, zone TEXT NOT NULL,
    quiet INTEGER NOT NULL, hot INTEGER NOT NULL, since INTEGER NOT NULL,
    last_offer INTEGER NOT NULL, rest INTEGER NOT NULL DEFAULT 0)`,
  'CREATE INDEX IF NOT EXISTS quest_day_count ON quest_offers(visitor,created)',
  'CREATE TABLE IF NOT EXISTS quest_heat (id INTEGER PRIMARY KEY,revision TEXT NOT NULL,observed INTEGER NOT NULL,enabled INTEGER NOT NULL)',
  `CREATE TABLE IF NOT EXISTS quest_decisions (
    offer_key TEXT PRIMARY KEY, selection TEXT NOT NULL, origin_load INTEGER NOT NULL,
    destination_load INTEGER NOT NULL, matched INTEGER NOT NULL)`,
  'CREATE TABLE IF NOT EXISTS quest_demo_clock (visitor TEXT PRIMARY KEY, skipped INTEGER NOT NULL)',
  ...shopSchema,
]

const ready = new WeakSet<D1Database>()
export async function ensureTables(db: D1Database) {
  if (ready.has(db)) return
  // Only share readiness, never an in-flight binding operation from a different request.
  await db.batch(schema.map(sql => db.prepare(sql)))
  ready.add(db)
}
export class Problem extends Error {
  status: number
  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}
export type Context = { rehearsal?:boolean; feed?:boolean; account?: { xp: number; coins: number }; demo?: DemoPerson; db: D1Database; hash: string; now: number; room: string }
const localDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Bucharest', year: 'numeric', month: '2-digit', day: '2-digit',
})
export const dayInRomania = (time:number)=>localDate.format(time)

export function codeFor(length: number) {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
  return Array.from(crypto.getRandomValues(new Uint8Array(length)), n => alphabet[n % alphabet.length]).join('')
}
