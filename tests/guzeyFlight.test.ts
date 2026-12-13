import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Sight } from '../src/physics/boresight.ts'
import { RAILGUN } from '../src/physics/railgunImpulse.ts'
import { Audience, GESTURES, saying } from '../src/street/guzeyAudience.ts'

const sight: Sight = { eye: [0, 0, 1.2], look: [0.6, 0.8, 0] }
const start = 9
// The clip starts after the walker speaks. Only its last seven seconds are airborne.
const hit = start + saying(GESTURES.railgun.speech) + RAILGUN.charge

function flight(sample = 0.5) {
  const person = new Audience()
  person.survey([0, 2, 0], sight, start, true)
  assert.ok(person.act('railgun', () => sample))
  return person
}

function close(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-7, `expected ${expected}, got ${actual}`)
}

function atBench(person: Audience, time: number) {
  const { east, north, lift } = person.flung(time)
  close(Math.hypot(east, north, lift), 0)
}

test('Alexey peaks at 3.5 seconds and returns to the bench at the end of the sound', () => {
  const person = flight()
  atBench(person, hit)
  const apex = person.flung(hit + 3.5)
  close(apex.lift, 60.08625)
  close(apex.east, 60)
  close(apex.north, 80)
  for (const t of [0.5, 1.75, 3, 4, 5.25, 6.5]) {
    close(person.flung(hit + t).lift, apex.lift - (9.81 / 2) * (t - 3.5) ** 2)
  }
  atBench(person, hit + 7)
  atBench(person, hit + 8)
})

test('the 100 metre excursion varies to either side of the view at the gesture', () => {
  const angles = [0, 0.99].map((sample) => {
    const person = flight(sample)
    person.survey([0, 2, 0], { ...sight, look: [0, 1, 0] }, hit, true)
    const { east, north } = person.flung(hit + 3.5)
    close(Math.hypot(east, north), 100)
    const angle = Math.atan2(0.6 * north - 0.8 * east, 0.6 * east + 0.8 * north)
    assert.ok(Math.abs(angle) <= Math.PI / 12 + 1e-9)
    return angle
  })
  assert.ok(angles[0] * angles[1] < 0)
})

test('a midair repeat carries all three offsets into the new flight and still lands at home', () => {
  const person = flight()
  const repeat = hit + 1.75
  const before = person.flung(repeat)
  person.survey([0, 2, 0], sight, repeat, true)
  assert.ok(person.act('railgun', () => 0.99))
  const after = person.flung(repeat)
  close(after.east, before.east)
  close(after.north, before.north)
  close(after.lift, before.lift)
  atBench(person, repeat + 7)
})
