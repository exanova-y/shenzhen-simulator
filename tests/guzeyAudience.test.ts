// Greeting, telling off or robbing Alexey on his seat: run with `npx tsx --test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Audience, GESTURES } from '../src/street/guzeyAudience.ts'
import { custody } from '../src/street/jensenAwareness.ts'
import type { Sight, Vector } from '../src/physics/boresight.ts'

// Alexey sits 2 m north; the walker looks north at his chest, or east past him.
const seat: Vector = [0, 2, 0]
const north: Sight = { eye: [0, 0, 1.6], look: [0, 0.97, -0.24] }
const east: Sight = { eye: [0, 0, 1.6], look: [1, 0, 0] }

test('the crosshair can select a nearby speaker while walking', () => {
  const alexey = new Audience()
  alexey.survey(seat, east, 0)
  assert.deepEqual(alexey.offered, [])
  alexey.survey(seat, north, 0.1)
  assert.deepEqual(alexey.offered, ['greet', 'complain', 'firecrackers', 'railgun'])
  alexey.survey(seat, null, 0.2)
  assert.deepEqual(alexey.offered, [])
  assert.equal(alexey.act('greet'), false)
})

test('a greeting gets an answer in his bubble, then a pause before the next', () => {
  const alexey = new Audience()
  alexey.survey(seat, north, 0)
  assert.ok(alexey.act('greet', () => 0))
  assert.deepEqual(
    alexey.speech,
    { text: GESTURES.greet.speech, id: 1, at: 0 },
    'the walker speaks',
  )
  assert.equal(alexey.line(0.1), null, 'he waits for the walker to finish, then looks up')
  const answering = alexey.attention - 1
  assert.equal(alexey.line(answering)?.text, GESTURES.greet.answers[0])
  assert.equal(alexey.line(answering)?.speaker, 'guzey')
  assert.deepEqual(alexey.offered, [], 'no second greeting straight away')
  alexey.survey(seat, north, 40)
  assert.deepEqual(alexey.offered, ['greet', 'complain', 'firecrackers', 'railgun'])
  assert.equal(alexey.line(40), null)
})

test('the book stays in his hand and the pocket stays empty during a conversation', () => {
  custody.restart()
  const alexey = new Audience()
  alexey.survey(seat, north, 0)
  const before = custody.situation.holdings.stock.book
  assert.equal(alexey.book(0), 'first')
  assert.ok(alexey.act('greet'))
  assert.equal(alexey.book(45), 'first')
  assert.equal(custody.situation.holdings.stock.book, before)
  custody.restart()
})

test('in view within the full-detail radius, the gestures are offered without the crosshair', () => {
  const alexey = new Audience()
  alexey.survey(seat, east, 0, true)
  assert.equal(alexey.aimed, false)
  assert.deepEqual(alexey.offered, ['greet', 'complain', 'firecrackers', 'railgun'])
  alexey.survey(seat, east, 0.1, false)
  assert.deepEqual(alexey.offered, [], 'out of view')
  alexey.survey(seat, null, 0.2, true)
  assert.deepEqual(alexey.offered, [], 'not walking: on a roof or a cable')
})

test('from the walker’s first word until his answer, he is taken aback', () => {
  const alexey = new Audience()
  alexey.survey(seat, north, 10)
  assert.equal(alexey.hushed(10), false)
  alexey.act('complain', () => 0)
  assert.ok(alexey.hushed(10), 'from the first word')
  assert.ok(alexey.hushed(20), 'all through the complaint')
  const answering = alexey.attention - 1
  assert.equal(alexey.hushed(answering), false, 'his answer ends it')
  assert.equal(alexey.line(answering)?.text, GESTURES.complain.answers[0])
})

test('the conversation menu clears beyond the people LOD 2 radius', () => {
  const alexey = new Audience()
  alexey.survey(seat, east, 0, true)
  assert.ok(alexey.offered.length)
  alexey.survey([0, 6, 0], east, 1, true)
  assert.ok(alexey.offered.length)
  alexey.survey([0, 8.01, 0], east, 2, true)
  assert.deepEqual(alexey.offered, [])
})
