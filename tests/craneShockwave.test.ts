import assert from 'node:assert/strict'
import { test } from 'node:test'
import { craneShockwave } from '../src/physics/craneShockwave.ts'
import { flight, type Vec3 } from '../src/physics/sinusoidalFerry.ts'

const origin: Vec3 = [0, 0, 0]

test('a travelling wave lifts nearby birds, weakens with distance and clears at five seconds', () => {
  const near: Vec3 = [12, 0, 5]
  const far: Vec3 = [36, 0, 15]
  assert.equal(craneShockwave(origin, -0.01, null), undefined)
  const wave = craneShockwave(origin, 1.4, null)!
  assert.equal(craneShockwave(origin, 0.8, null)!(near), near)
  const [east, north, up] = wave(near)
  assert.ok(east > near[0] && up > near[2])
  assert.equal(north, 0)
  assert.equal(wave(far), far)
  const later = craneShockwave(origin, 3.4, null)!
  assert.ok(later(far)[2] > far[2])
  assert.ok(later(far)[2] - far[2] < up - near[2])
  assert.ok(later(near)[2] < up)
  assert.deepEqual(later([0, 0, 80]), [0, 0, 80])
  assert.ok(craneShockwave(origin, 4.99, null)!(near)[2] - near[2] < 0.001)
  assert.equal(craneShockwave(origin, 5, null), undefined)
})

test('a wrapped crane banks away from the nearest copy without changing its delivery', () => {
  const wave = craneShockwave(origin, 1, {
    origin: [0, 0],
    angle: 0,
    start: 0,
    period: [100, 100],
  })!
  const route = (gust?: typeof wave) => flight(0, 0, [[40, 0, 30]], [[96, 0, 6]], null, [], gust)
  const calm = route()
  const moved = route(wave)
  assert.ok(moved.at[0] < calm.at[0] && moved.at[2] > calm.at[2])
  assert.notDeepEqual(moved.heading, calm.heading)
  assert.equal(moved.hall, calm.hall)
  assert.equal(moved.laden, calm.laden)
})
