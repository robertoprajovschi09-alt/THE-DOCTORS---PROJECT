import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PEOPLE } from '../src/demo/people.ts'
import { beerEvents } from '../src/home/homeData.ts'

const booklet = readFileSync(new URL('../mockups/pasaport-nibiru.html', import.meta.url), 'utf8')
const groups = [...booklet.matchAll(/<div [^>]*data-key="(\w+)"[^>]*>([^<]+)<\/div>/g)]
const options = Object.fromEntries(groups.map(([, key, labels]) => [key, labels.split(',')]))

test('Pașaportul permite toate răspunsurile celor trei profiluri, în toate cele șase categorii', () => {
  assert.equal(groups.length, 6)
  for (const person of PEOPLE) {
    assert.deepEqual(Object.keys(options).sort(), Object.keys(person.answers).sort())
    for (const [key, selections] of Object.entries(person.answers)) {
      for (const label of selections) assert.ok(options[key].includes(label), [person.name, key, label].join(' · '))
    }
  }
})

test('Artiștii din pașaport se regăsesc în programul demo', () => {
  const artists = new Set(beerEvents.map(event => event.artist))
  for (const artist of options.artisti) assert.ok(artists.has(artist), artist)
})
