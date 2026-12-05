// Riding the sampans: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { floor, pose, walled } from '../src/physics/deck.ts'
import { grounded, stepVertical, type Vertical } from '../src/physics/motion.ts'
import { Ferry, harbour } from '../src/scene/ferry.ts'
import type { Point } from '../src/street/types.ts'
import type { Boat } from '../src/street/water.ts'

// A boat pointing east, wandering 6 m either way.
const boat: Boat = { center: [10, 20], angle: 0, drift: 6 }
const bow = (t: number): Point => [pose(boat, 0, t).at[0] + 1.8, 20]

test('the bow and stern hold the feet up; the water beside the boat does not', () => {
  const now = pose(boat, 0, 0)
  const top = floor(boat, now, bow(0), 0)
  assert.ok(top !== null && top > 0 && top < 0.3, `bow at ${top}`)
  assert.ok(floor(boat, now, [now.at[0] - 1.8, 20], 0) !== null)
  assert.equal(floor(boat, now, [now.at[0], 22], 0), null)
})

test('the canopy is too low to walk under, but its roof holds someone who lands on it', () => {
  const now = pose(boat, 0, 0)
  const middle = now.at
  assert.ok(walled(boat, now, middle, 0.1))
  assert.ok(!walled(boat, now, bow(0), 0.1))
  const roof = floor(boat, now, middle, 1.2)
  assert.ok(roof !== null && roof > 1, `roof at ${roof}`)
})

test('a walker standing on the bow is carried along with no say in where it goes', () => {
  harbour.boats = [boat]
  const ferry = new Ferry()
  const dt = 1 / 60
  const start = bow(0)
  // three.js eye: x east, z south.
  const eye = { x: start[0], z: -start[1] }
  const deck = floor(boat, pose(boat, 0, 0), start, 0)!
  const v: Vertical = { height: deck, velocity: 0, flying: false, floor: deck }
  for (let t = 0; t < 10; t += dt) {
    ferry.carry(eye, v, t)
    // No keys held: the walker stands still on the boards.
    const at: Point = [eye.x, -eye.z]
    v.floor = ferry.floor(at, v.height, -0.85)
    stepVertical(v, 0, dt)
    assert.ok(grounded(v), `fell off at ${t.toFixed(2)} s`)
  }
  // The boat drifted east over those ten seconds; so did the walker, still at the bow.
  const [x] = bow(10)
  assert.ok(Math.abs(eye.x - x) < 0.02, `walker at ${eye.x}, bow at ${x}`)
  assert.ok(eye.x - start[0] > 3, `carried ${eye.x - start[0]} m`)
  assert.equal(
    ferry.footing({ wet: () => true, material: () => 'stone' } as never).material(start, 0),
    'wood',
  )
  harbour.boats = []
})

test('stepping into the canopy from the bow is stopped; walking on the bow is not', () => {
  harbour.boats = [boat]
  const ferry = new Ferry()
  ferry.carry({ x: 0, z: 0 }, { height: 0, velocity: 0, flying: false, floor: 0 }, 0)
  const relief = { slide: (p: Point, e: number, n: number): Point => [p[0] + e, p[1] + n] }
  const from = bow(0)
  const walk = (east: number) => ferry.walk(from, relief as never, [east, 0], [], 0.15)
  assert.deepEqual(walk(-1), from)
  assert.notDeepEqual(walk(0.3), from)
  harbour.boats = []
})
