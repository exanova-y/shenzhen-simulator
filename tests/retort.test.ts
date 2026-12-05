// Telling a phone user to stop scrolling: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ANSWERS, COOLDOWN, REACH, Retort } from '../src/street/retort.ts'
import type { Sight } from '../src/physics/boresight.ts'
import type { Bystander, Reply } from '../src/street/retort.ts'

// Three people in a line due north; the walker looks north at chest height.
const people: Bystander[] = [
  { position: [0, 1.5], height: 1.7 },
  { position: [0, 2], height: 1.7, phone: 'reading' },
  { position: [0, 2 * REACH], height: 1.7, phone: 'reading' },
]
const north: Sight = { eye: [0, 0, 1.6], look: [0, 1, 0] }
const east: Sight = { eye: [0, 0, 1.6], look: [1, 0, 0] }
const ledger = () => {
  const awards: number[] = []
  return { awards, retort: new Retort((points) => awards.push(points)) }
}

test('the remark is offered to the nearest phone user under the crosshair in reach', () => {
  const { retort } = ledger()
  retort.survey(people, north, 0)
  assert.equal(retort.candidate, 1)
  retort.survey(people, east, 0.5)
  assert.equal(retort.candidate, null, 'looking away')
  retort.survey(people, null, 1)
  assert.equal(retort.candidate, null)
  assert.equal(retort.speak(), null)
})

test('each answer scores as asked: angry −5, ignore 0, chat +3, stare −1', () => {
  const expected: Record<Reply, number> = { anger: -5, ignore: 0, chat: 3, stare: -1 }
  for (const [reply, points] of Object.entries(expected))
    assert.equal(ANSWERS[reply as Reply].points, points)
  // random() = k/4 picks the k-th answer, in the order they are listed.
  ;(Object.keys(ANSWERS) as Reply[]).forEach((reply, k) => {
    const { awards, retort } = ledger()
    retort.survey(people, north, 0)
    const exchange = retort.speak(() => (k + 0.5) / 4)
    assert.equal(exchange?.reply, reply)
    assert.deepEqual(awards, [expected[reply]])
  })
})

test('all four answers come up, about equally often', () => {
  const counts = new Map<Reply, number>()
  for (let n = 0; n < 4000; n++) {
    const { retort } = ledger()
    retort.survey(people, north, 0)
    const reply = retort.speak()!.reply
    counts.set(reply, (counts.get(reply) ?? 0) + 1)
  }
  assert.equal(counts.size, 4)
  for (const count of counts.values()) assert.ok(count > 800 && count < 1200, `${count}`)
})

test('the answer shows over their head after a beat; whoever is not ignoring looks at you', () => {
  const { retort } = ledger()
  retort.survey(people, north, 10)
  retort.speak(() => 0.6) // chat
  assert.equal(retort.line(1, 10), null)
  assert.ok(retort.line(1, 11))
  assert.ok(retort.attention(1) > 15)
  assert.equal(retort.line(0, 11), null)

  const quiet = ledger().retort
  quiet.survey(people, north, 10)
  quiet.speak(() => 0.3) // ignore
  assert.equal(quiet.line(1, 11), null)
  assert.equal(quiet.attention(1), -Infinity)
})

test('the same person cannot be told again until the cooldown passes', () => {
  const { retort } = ledger()
  retort.survey(people, north, 0)
  retort.speak()
  retort.survey(people, north, 1)
  assert.equal(retort.remarkable, false, 'still in their sights, but not to be told again')
  assert.equal(retort.speak(), null)
  retort.survey(people, north, COOLDOWN + 1)
  assert.equal(retort.remarkable, true)
})
