// Falling off a tree, as against climbing down it: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { climb } from '../src/physics/climb.ts'
import { stepVertical, type Vertical } from '../src/physics/motion.ts'
import { Tumble } from '../src/physics/tumble.ts'
import type { Point } from '../src/street/types.ts'
import { FALL, Ledger } from '../src/street/irresponsibilityScore.ts'

const DT = 1 / 60
const AT: Point = [0, 0]
const TRUNK: Point = [0, 0.5] // just ahead, north
const NORTH: Point = [0, 1]

/** Runs `frames` frames: on the trunk if `trunk`, pushing W (+1), S (−1) or neither; counts falls. */
function run(v: Vertical, tumble: Tumble, frames: number, trunk: Point | null, forward: number) {
  let falls = 0
  for (let i = 0; i < frames; i++) {
    const clinging = climb(v, AT, trunk, NORTH, forward, DT)
    if (!clinging) stepVertical(v, 0, DT)
    if (tumble.observe(v, clinging, false)) falls++
  }
  return falls
}

const street = (): Vertical => ({ height: 0, velocity: 0, flying: false, floor: 0 })

test('letting go of the trunk halfway up is a fall, once', () => {
  const v = street()
  const tumble = new Tumble()
  assert.equal(run(v, tumble, 180, TRUNK, 1), 0) // 3 s up at 1.4 m/s
  assert.ok(v.height > 4)
  assert.equal(run(v, tumble, 120, null, 0), 1) // step away: down to the street
  assert.equal(v.height, 0)
  assert.equal(run(v, tumble, 60, null, 0), 0)
})

test('climbing down the trunk is not a fall', () => {
  const v = street()
  const tumble = new Tumble()
  run(v, tumble, 180, TRUNK, 1)
  assert.equal(run(v, tumble, 240, TRUNK, -1), 0)
  assert.equal(v.height, 0)
})

test('stepping off the boughs is a fall; a hop on them is not', () => {
  const v = street()
  const tumble = new Tumble()
  run(v, tumble, 60, TRUNK, 1)
  // Up on the boughs, 5 m: standing, not clinging.
  Object.assign(v, { height: 5, floor: 5, velocity: 0 })
  assert.equal(run(v, tumble, 30, null, 0), 0)
  v.velocity = 4.2 // a jump
  assert.equal(run(v, tumble, 60, null, 0), 0)
  v.floor = 0 // walked off the edge
  assert.equal(run(v, tumble, 120, null, 0), 1)
})

test('a drop from a planter or a jump on the street is not a fall off a tree', () => {
  const v = { ...street(), height: 0.9, floor: 0 }
  const tumble = new Tumble()
  assert.equal(run(v, tumble, 60, null, 0), 0)
  v.velocity = 4.2
  assert.equal(run(v, tumble, 60, null, 0), 0)
})

test('gliding off the tree is flying, not falling', () => {
  const v = street()
  const tumble = new Tumble()
  run(v, tumble, 180, TRUNK, 1)
  assert.equal(tumble.observe(v, false, true), false) // the wing spreads
  Object.assign(v, { height: 0, velocity: 0 })
  assert.equal(tumble.observe(v, false, false), false) // and lands
})

test('a fall adds one point and says so', () => {
  const ledger = new Ledger()
  const before = ledger.points
  ledger.fell()
  assert.equal(ledger.points - before, FALL)
  assert.equal(FALL, 1)
  assert.equal(ledger.notice?.text, 'You fell off the tree. Skill issue.')
  assert.equal(ledger.notice?.points, 1)
})
