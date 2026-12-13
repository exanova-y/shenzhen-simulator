// The player's moves and crosshair choices (src/affordances.ts): run with `npx tsx --test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { affordances, MOVES, type Stance } from '../src/affordances.ts'
import { audience, GESTURES } from '../src/street/guzeyAudience.ts'
import { custody } from '../src/street/jensenAwareness.ts'
import type { Sight, Vector } from '../src/physics/boresight.ts'

const STANCES = [...new Set(MOVES.flatMap((m) => [...m.from, m.to]))] as Stance[]

/** Every stance reachable from `start` along the moves. */
function reach(start: Stance, moves = MOVES): Set<Stance> {
  const seen = new Set<Stance>([start])
  for (let grew = true; grew;) {
    grew = false
    for (const { from, to } of moves)
      if (!seen.has(to) && from.some((s) => seen.has(s))) grew = seen.add(to).size > 0
  }
  return seen
}

test('every stance can be reached from walking, and walking from every stance', () => {
  assert.deepEqual([...reach('walking')].sort(), [...STANCES].sort())
  for (const stance of STANCES) assert.ok(reach(stance).has('walking'), `stuck in ${stance}`)
})

test('the game over is left only by a restart', () => {
  const out = MOVES.filter((m) => m.from.includes('over'))
  assert.deepEqual(
    out.map((m) => m.input),
    ['restart'],
  )
})

test('no move goes nowhere or names the same state twice', () => {
  for (const { from, to } of MOVES) {
    assert.ok(!from.includes(to), `${to} to itself`)
    assert.equal(new Set(from).size, from.length)
  }
})

test('with Alexey under the crosshair, his three gestures are offered on 1 to 3', () => {
  custody.restart()
  const sight: Sight = { eye: [0, 0, 1.6], look: [0, 0.97, -0.24] }
  const seat: Vector = [0, 2, 0]
  audience.survey(seat, sight, 0)
  const { choices, keys } = affordances.offer()
  assert.deepEqual(
    choices.map((c) => c.label),
    [GESTURES.greet.label, GESTURES.complain.label, GESTURES.railgun.label],
  )
  for (const choice of choices) assert.doesNotMatch(choice.label, /alexey/i)
  assert.deepEqual(keys, ['Digit1', 'Digit2', 'Digit3'])
  choices[2].act()
  assert.deepEqual(affordances.offer().keys, [])
  audience.survey(seat, sight, 4)
  assert.deepEqual(affordances.offer().keys, ['Digit3'])
  affordances.offer().choices[0].act()
  assert.equal(audience.beamTime(4), 0)
  audience.survey(seat, null, 4.1)
  assert.deepEqual(affordances.offer().choices, [])
})
