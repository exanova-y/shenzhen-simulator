// The civic loudspeaker's schedule and how it is heard: run with `pnpm test`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { FIRST, PERIOD, onAir, reception } from '../src/acoustics/airtime.ts'
import { Relief } from '../src/physics/collision.ts'
import { relief } from '../src/physics/relief.ts'
import { footprint, post } from '../src/street/civic.ts'
import { routes } from '../src/street/crowd.ts'
import { contains, distanceToLine } from '../src/street/polygon.ts'
import type { Street } from '../src/street/types.ts'

const LENGTH = 82.6 // seconds: the recording
const street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
) as Street

test('on air from FIRST for the length of the clip, then again every five minutes', () => {
  assert.equal(onAir(0, LENGTH), null)
  assert.equal(onAir(FIRST, LENGTH), 0)
  assert.equal(onAir(FIRST + 30, LENGTH), 30)
  assert.equal(onAir(FIRST + LENGTH + 1, LENGTH), null)
  assert.equal(onAir(FIRST + PERIOD + 10, LENGTH), 10)
})

const eye = (east: number, north: number) => ({ x: east, y: 1.7, z: -north })

test('loud beneath the post, fading with distance, silent far off', () => {
  const at: [number, number] = [0, 0]
  const near = reception(at, eye(0, 2), 0, null).level
  const mid = reception(at, eye(0, 40), 0, null).level
  assert.ok(near > 0.5, `near ${near}`)
  assert.ok(mid > 0 && mid < near / 4, `mid ${mid}`)
  assert.equal(reception(at, eye(0, 200), 0, null).level, 0)
})

test('heard on the side it stands: facing north, a post to the east is on the right', () => {
  assert.ok(reception([20, 0], eye(0, 0), 0, null).pan > 0.9)
  assert.ok(reception([-20, 0], eye(0, 0), 0, null).pan < -0.9)
  // Turned to face east (yaw −π/2 turns right), the same post is straight ahead.
  assert.ok(Math.abs(reception([20, 0], eye(0, 0), -Math.PI / 2, null).pan) < 0.05)
})

test('the post stands on open paving, clear of every walking and scooter lane', () => {
  const civic = post(street)
  const world = new Relief(relief(street))
  for (const corner of footprint(civic)) {
    assert.ok(
      street.surfaces.some((s) => contains(s.outline, corner)),
      'on paving',
    )
    assert.ok(
      world.at(corner).every((s) => s.kind === 'skin'),
      'nothing else stands there',
    )
  }
  const lanes = routes(street, world)
  assert.ok(
    lanes.every((lane) => distanceToLine(lane, civic.at) > 2.5),
    'off the lanes',
  )
})
