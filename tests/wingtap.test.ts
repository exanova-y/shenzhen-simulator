// When a double tap of Space spreads the wing on the torus: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { advance } from '../src/physics/aerofoil.ts'
import { wingTap } from '../src/physics/flight.ts'
import type { Vertical } from '../src/physics/motion.ts'

const DT = 1 / 60
const body = (height: number, flying: boolean, velocity = 0): Vertical => ({
  height,
  velocity,
  flying,
  floor: 0,
})

test('hovering, a double tap glides instead of dropping', () => {
  const v = body(60, true)
  const g = wingTap(null, v, false, 6, 0)
  assert.ok(g)
  assert.equal(v.flying, true)
})

test('a slow glide from a hover dives, then the air holds it', () => {
  const g = wingTap(null, body(60, true), false, 0, 0)!
  let [height, time] = [60, 0]
  for (; height > 0 && time < 120; time += DT) {
    advance(g, 0, 0, false, DT)
    height += g.speed * Math.sin(g.path) * DT
  }
  // Free fall from 60 m takes 3.5 s; the glide lasts far longer.
  assert.ok(time > 15, `aloft ${time.toFixed(1)} s`)
})

test('gliding, a double tap folds the wing and the walker falls', () => {
  const v = body(30, true)
  const g = wingTap(null, v, false, 20, 0)!
  g.path = -0.1
  assert.equal(wingTap(g, v, false, 20, 0), null)
  assert.equal(v.flying, false)
  assert.ok(v.velocity < 0)
})

test('from the ground a walk takes off into powered flight, a run into a glide', () => {
  const walked = body(0.2, false, 4)
  assert.equal(wingTap(null, walked, true, 6, 0), null)
  assert.equal(walked.flying, true)
  assert.ok(wingTap(null, body(0.2, false, 4), true, 24, 0))
})
