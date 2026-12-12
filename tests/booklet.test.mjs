import test from 'node:test'
import assert from 'node:assert/strict'
import { PEOPLE } from '../src/demo/people.ts'
import { beerEvents } from '../src/home/homeData.ts'
import { legacyOptions, readLegacy, saveLegacy } from '../src/passport/legacy.ts'

const key = 'nibiru.passport.answers.v1'
const otherKey = 'nibiru.passport.other.v1'
const v2 = 'nibiru.passport.details.v2'
const retired = 'Ștampile de colecție'

function storage(t) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const rows = new Map()
  const store = {
    getItem: name => rows.get(name) ?? null,
    setItem: (name, value) => rows.set(name, value),
  }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: store })
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  })
  return rows
}

test('Cele șase categorii au toate opțiunile valide ale profilurilor demo', () => {
  assert.deepEqual(Object.values(legacyOptions).map(values => values.length), [10, 6, 10, 10, 10, 8])
  assert.ok(!legacyOptions.recompense.includes(retired))
  for (const person of PEOPLE) {
    assert.deepEqual(Object.keys(legacyOptions).sort(), Object.keys(person.answers).sort())
    for (const [field, selections] of Object.entries(person.answers)) {
      for (const label of selections) assert.ok(legacyOptions[field].includes(label), [person.name, field, label].join(' · '))
    }
  }
})

test('Artiștii din pașaport se regăsesc în programul demo', () => {
  const artists = new Set(beerEvents.map(event => event.artist))
  for (const artist of legacyOptions.artisti) assert.ok(artists.has(artist), artist)
})

test('Un pașaport fără răspunsuri nu primește selecții implicite și nu scrie nimic la citire', t => {
  const rows = storage(t)
  assert.ok(Object.values(readLegacy('').answers).every(values => values.length === 0))
  assert.deepEqual(readLegacy('').other, {})
  assert.equal(rows.size, 0)
})

test('Un răspuns retras sau corupt nu invalidează ceilalți artiști, premii sau valori libere', t => {
  const rows = storage(t)
  const raw = JSON.stringify({
    ...PEOPLE[0].answers, recompense: [retired, 'Monede', 'Monede', 'Premiu viitor', 4, null],
    muzica: ['Rock', 'Necunoscut', 'Pop'], mancare: 'invalid',
  })
  rows.set(key, raw)
  rows.set(otherKey, JSON.stringify({ artisti: ' Solist invitat ', recompense: 'Stampile de colectie', mancare: 'Paste' }))
  const initial = readLegacy('')
  assert.deepEqual(initial.answers.recompense, ['Monede'])
  assert.deepEqual(initial.answers.muzica, ['Rock', 'Pop'])
  assert.deepEqual(initial.answers.mancare, [])
  assert.deepEqual(initial.answers.artisti, PEOPLE[0].answers.artisti)
  assert.deepEqual(initial.other, { artisti: 'Solist invitat', mancare: 'Paste' })
  assert.equal(rows.size, 2)
  assert.equal(saveLegacy('', 'recompense', ['Bilete', retired, 'Bilete'], '  Excursie  '), true)
  assert.equal(rows.get(key), raw)
  assert.equal(rows.size, 3)
  assert.ok(!rows.get(v2).includes(retired))
  assert.deepEqual(JSON.parse(rows.get(v2)).unmapped, { recompense: ['Premiu viitor'], muzica: ['Necunoscut'] })
  const saved = readLegacy('')
  assert.deepEqual(saved.answers, { ...initial.answers, recompense: ['Bilete'] })
  assert.deepEqual(saved.other, { ...initial.other, recompense: 'Excursie' })
  assert.equal(saveLegacy('', 'recompense', ['Monede'], ''), true)
  assert.deepEqual(readLegacy('').other, initial.other)
  assert.deepEqual(readLegacy('').answers.recompense, ['Monede'])
})

test('O corectare sau o ștergere explicită rămâne izolată la profilul respectiv', t => {
  const rows = storage(t)
  const person = PEOPLE[0]
  const suffix = '.' + person.id
  rows.set(key, JSON.stringify({ muzica: ['Rock'] }))
  assert.deepEqual(readLegacy(suffix, person.answers).answers, person.answers)
  assert.ok(saveLegacy(suffix, 'muzica', [], ''))
  assert.ok(saveLegacy(suffix, 'artisti', ['Dariox'], 'Alt artist'))
  assert.deepEqual(readLegacy(suffix, person.answers).answers, { ...person.answers, muzica: [], artisti: ['Dariox'] })
  assert.deepEqual(readLegacy('').answers.muzica, ['Rock'])
  assert.deepEqual(readLegacy('').other, {})
  assert.deepEqual(readLegacy('.alex_explorer').answers.artisti, [])
  assert.deepEqual(readLegacy(suffix).other, { artisti: 'Alt artist' })
})

test('Datele vechi rămân intacte la o eroare de citire sau de scriere', t => {
  const rows = storage(t)
  rows.set(key, JSON.stringify({ muzica: ['Rock'] }))
  rows.set(otherKey, '{')
  assert.deepEqual(readLegacy('').answers.muzica, ['Rock'])
  assert.equal(saveLegacy('', 'muzica', ['House'], ''), false)
  assert.equal(rows.get(otherKey), '{')
  assert.equal(rows.has(v2), false)
  rows.delete(otherKey)
  assert.equal(saveLegacy('', 'muzica', ['House'], 'Jazz'), true)
  const previous = new Map(rows)
  localStorage.setItem = () => { throw new Error('full') }
  assert.equal(saveLegacy('', 'muzica', ['Pop'], ''), false)
  assert.deepEqual(rows, previous)
  assert.deepEqual(readLegacy('').answers.muzica, ['House'])
  assert.equal(readLegacy('').other.muzica, 'Jazz')
  localStorage.getItem = () => { throw new Error('unavailable') }
  assert.equal(saveLegacy('', 'muzica', ['Pop'], ''), false)
  assert.deepEqual(rows, previous)
})
