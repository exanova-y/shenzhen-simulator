// Telling a phone user to stop scrolling: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ANSWERS, COOLDOWN, REACH, Retort } from '../src/street/retort.ts'
import type { Bystander, Reply } from '../src/street/retort.ts'

const people: Bystander[] = [
  { position: [0, 1.5], phone: false },
  { position: [0, 2], phone: true },
  { position: [0, 2 * REACH], phone: true },
]
const ledger = () => {
  const awards: number[] = []
  return { awards, retort: new Retort((points) => awards.push(points)) }
}

test('the remark is offered to the nearest phone user in reach, nobody else', () => {
  const { retort } = ledger()
  retort.survey(people, [0, 0], 0)
  assert.equal(retort.candidate, 1)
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
    retort.survey(people, [0, 0], 0)
    const exchange = retort.speak(() => (k + 0.5) / 4)
    assert.equal(exchange?.reply, reply)
    assert.deepEqual(awards, [expected[reply]])
  })
})

test('all four answers come up, about equally often', () => {
  const counts = new Map<Reply, number>()
  for (let n = 0; n < 4000; n++) {
    const { retort } = ledger()
    retort.survey(people, [0, 0], 0)
    const reply = retort.speak()!.reply
    counts.set(reply, (counts.get(reply) ?? 0) + 1)
  }
  assert.equal(counts.size, 4)
  for (const count of counts.values()) assert.ok(count > 800 && count < 1200, `${count}`)
})

test('the answer shows over their head after a beat; whoever is not ignoring looks at you', () => {
  const { retort } = ledger()
  retort.survey(people, [0, 0], 10)
  retort.speak(() => 0.6) // chat
  assert.equal(retort.line(1, 10), null)
  assert.ok(retort.line(1, 11))
  assert.ok(retort.attention(1) > 15)
  assert.equal(retort.line(0, 11), null)

  const quiet = ledger().retort
  quiet.survey(people, [0, 0], 10)
  quiet.speak(() => 0.3) // ignore
  assert.equal(quiet.line(1, 11), null)
  assert.equal(quiet.attention(1), -Infinity)
})

test('the same person cannot be told again until the cooldown passes', () => {
  const { retort } = ledger()
  retort.survey(people, [0, 0], 0)
  retort.speak()
  retort.survey(people, [0, 0], 1)
  assert.equal(retort.candidate, null)
  retort.survey(people, [0, 0], COOLDOWN + 1)
  assert.equal(retort.candidate, 1)
})
