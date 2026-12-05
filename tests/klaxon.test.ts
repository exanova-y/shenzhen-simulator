// The scooter horn's rhythms: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { presses, rhythm, type Rhythm } from '../src/acoustics/klaxon.ts'
import { seeded } from '../src/street/polygon.ts'

const ALL: Rhythm[] = ['double', 'lean', 'tantrum', 'escalation', 'jingle']
const TAKE = 2 / 1.04 // seconds of horn tone at the highest pitch nudge

test('every rhythm comes up, the double tap most often', () => {
  const random = seeded(3)
  const counts = new Map<Rhythm, number>()
  for (let i = 0; i < 4000; i++) {
    const name = rhythm(random)
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  assert.deepEqual([...counts.keys()].sort(), [...ALL].sort())
  const most = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0]
  assert.equal(most, 'double')
})

test('presses never overlap and every hold fits the horn take', () => {
  const random = seeded(8)
  for (const name of ALL) {
    for (let k = 0; k < 50; k++) {
      const taps = presses(name, random)
      taps.forEach((tap, i) => {
        assert.ok(tap.hold > 0 && tap.hold <= TAKE, `${name} hold ${tap.hold}`)
        if (i) assert.ok(tap.at > taps[i - 1].at + taps[i - 1].hold, `${name} overlaps`)
      })
    }
  }
})

test('each rhythm has its shape', () => {
  const random = seeded(5)
  assert.equal(presses('double', random).length, 2)
  const lean = presses('lean', random)
  assert.equal(lean.length, 1)
  assert.ok(lean[0].hold >= 0.9, 'one long honk')
  assert.ok(presses('tantrum', random).length >= 5, 'a run of irritated jabs')
  const [a, b, c] = presses('escalation', random)
  assert.ok(c.hold > 4 * Math.max(a.hold, b.hold), 'beep, beep, BEEEP')
  assert.equal(presses('jingle', random).length, 7, 'shave and a haircut, two bits')
})
