import { test } from 'node:test'
import assert from 'node:assert/strict'
import { escape, type Hazard } from '../src/physics/evasion.ts'
import { Taxis, type Surroundings } from '../src/physics/taxis.ts'
import type { Point } from '../src/street/types.ts'

// A moped 10 m west, riding east at 5 m/s: in two seconds it passes x = 0.
const moped = (y = 0): Hazard => ({ position: [-10, y], velocity: [5, 0] })

test('a moped coming straight at it: step off its path, to its left if dead ahead', () => {
  assert.deepEqual(escape([0, 0], [moped()], null, 2.4), [-0, 1])
  const away = escape([0, 0.5], [moped()], null, 2.4)!
  assert.ok(away[1] > 0.99, 'already north of the path, so further north')
})

test('nothing to flee: a moped going away, far off, passing wide, or parked', () => {
  assert.equal(escape([0, 0], [{ position: [5, 0], velocity: [5, 0] }], null, 2.4), null)
  assert.equal(escape([0, 0], [{ position: [-40, 0], velocity: [5, 0] }], null, 2.4), null)
  assert.equal(escape([0, 0], [moped(5)], null, 2.4), null)
  assert.equal(escape([0, 0], [{ position: [-3, 0], velocity: [0, 0] }], null, 2.4), null)
})

test('an octobot gets out of the way of a moped riding through where it stands', () => {
  const taxis = new Taxis([[0, 0]], 8, 0.7)
  const world: Surroundings = { people: [], cell: null, passable: () => true, wet: () => false }
  let closest = Infinity
  for (let t = 0; t < 4; t += 0.05) {
    // The moped rides on regardless, as a rider would on a clear lane.
    const at: Point = [-10 + 5 * t, 0]
    taxis.step(t, 0.05, { ...world, hazards: [{ position: at, velocity: [5, 0] }] })
    const [x, y] = taxis.bots[0].position
    closest = Math.min(closest, Math.hypot(x - at[0], y - at[1]))
  }
  assert.ok(closest >= 1.7 - 1e-6, `came within ${closest.toFixed(2)} m of the moped`)
})
