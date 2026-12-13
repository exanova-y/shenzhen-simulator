import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Sight, Vector } from '../src/physics/boresight.ts'
import { inPeopleLod2, nearestFeet } from '../src/physics/peopleLod.ts'
import type { Cell } from '../src/physics/torus.ts'
import { Audience } from '../src/street/guzeyAudience.ts'
import { Retort } from '../src/street/retort.ts'

const north: Sight = { eye: [0, 0, 1.6], look: [0, 1, 0] }
const cell: Cell = { origin: [0, 0], angle: 0, start: 0, period: [500, 360] }

test('people LOD 2 includes 0 and 8 m and excludes the next centimetre', () => {
  const close = (feet: Vector) => inPeopleLod2(north, { feet, height: 1.7, radius: 0.3 })
  assert.ok(close([0, 0, 0]))
  assert.ok(close([3, 4, 0]))
  assert.ok(close([0, 8, 0]))
  assert.ok(!close([0, 8.01, 0]))
  assert.ok(!close([0, 0, 9.61]))
})

test('a seated person in view loses interaction prompts outside 8 m even when aimed at', () => {
  const person = new Audience()
  const sight: Sight = { eye: [0, 0, 1.2], look: [0, 1, 0] }
  person.survey([0, 8, 0], sight, 0, true)
  assert.ok(person.aimed && person.offered.length)
  person.survey([0, 8.01, 0], sight, 1, true)
  assert.equal(person.aimed, false)
  assert.deepEqual(person.offered, [])
  const home: Vector = [357, 0, 0]
  person.survey(nearestFeet(sight.eye, home, cell), sight, 2, true, home)
  assert.ok(!person.aimed && person.offered.length)
  assert.deepEqual(person.feet, home)
  person.survey(home, null, 3, true)
  assert.deepEqual(person.offered, [])
})

test('phone prompts use the nearest street copy and still require the crosshair', () => {
  const phones = new Retort(() => {})
  const people = [
    { position: [0, -492] as [number, number], height: 1.7, phone: 'reading' as const },
  ]
  phones.survey(people, north, 0, cell)
  assert.equal(phones.candidate, 0)
  phones.survey(people, { ...north, look: [1, 0, 0] }, 1, cell)
  assert.equal(phones.candidate, null)
  people[0].position[1] += 0.01
  phones.survey(people, north, 2, cell)
  assert.equal(phones.candidate, null)
})
