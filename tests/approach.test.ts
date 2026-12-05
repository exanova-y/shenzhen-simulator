// The nearest scooter's motor level and pitch: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loudness, nearest, pitch } from '../src/acoustics/approach.ts'
import type { Scooter } from '../src/physics/swerve.ts'
import type { Point } from '../src/street/types.ts'

// Only position and velocity are read; the rest of a scooter is irrelevant here.
const at = (position: Point, velocity: Point = [6, 0]) => ({ position, velocity }) as Scooter
const EYE = { x: 0, y: 1.6, z: 0 }

test('the nearest scooter is picked, in street axes (north is −z)', () => {
  const heard = nearest([at([0, 20]), at([0, 5], [3, 4])], EYE, null)
  assert.ok(Math.abs(heard.distance - Math.hypot(5, 1.6)) < 1e-9)
  assert.equal(heard.speed, 5)
})

test('no scooters is silence', () => {
  assert.equal(loudness(nearest([], EYE, null)), 0)
})

test('louder nearer, silent out of range and when stalled', () => {
  const near = loudness({ distance: 3, speed: 6 })
  const far = loudness({ distance: 15, speed: 6 })
  assert.ok(near > far && far > 0)
  assert.equal(loudness({ distance: 40, speed: 6 }), 0)
  assert.equal(loudness({ distance: 3, speed: 0 }), 0)
})

test('pitch rises with speed within limits', () => {
  assert.ok(pitch(7) > pitch(4.5))
  assert.equal(pitch(0), pitch(1))
  assert.equal(pitch(100), pitch(50))
})
