// The walker's wing and the lift equation: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  advance,
  launch,
  liftCoefficient,
  loadFactor,
  stallSpeed,
  type Glide,
} from '../src/physics/aerofoil.ts'

const DT = 1 / 60
const WALK = 6 // m/s, WalkControls' walk
const RUN = 24 // m/s, its run
const JUMP = 4.2 // m/s, motion.ts' jump
const ROTATE = 0.25 // rad; looking up about 14° at takeoff, as a pilot rotates

/**
 * Fly from the ground, looking up `rotate` for the first `hold` seconds and at
 * the horizon after. Returns seconds aloft and metres travelled.
 */
function flight(
  ground: number,
  rotate: number,
  hold = 1.5,
): { time: number; range: number; top: number } {
  const g: Glide = launch(ground, JUMP, 0)
  let [height, time, range, top] = [0, 0, 0, 0]
  while (time < 300) {
    advance(g, time < hold ? rotate : 0, 0, false, DT)
    height += g.speed * Math.sin(g.path) * DT
    range += g.speed * Math.cos(g.path) * DT
    top = Math.max(top, height)
    time += DT
    if (height <= 0) break
  }
  return { time, range, top }
}

test('the wing stalls between a walk and a run', () => {
  const stall = stallSpeed()
  assert.ok(stall > WALK && stall < RUN, `stall speed ${stall.toFixed(1)} m/s`)
})

test('lift rises with angle of attack, then falls past the stall', () => {
  assert.ok(liftCoefficient(0.1) > liftCoefficient(0))
  assert.ok(liftCoefficient(0.256) >= 1.39)
  assert.ok(liftCoefficient(0.6) < liftCoefficient(0.256))
})

test('a walking take-off falls back as from a jump', () => {
  const { time, top } = flight(WALK, ROTATE)
  assert.ok(time < 1.5, `aloft ${time.toFixed(2)} s`)
  assert.ok(top < 1.5, `peak ${top.toFixed(2)} m`)
})

test('a running take-off climbs and glides for a long way down the torus', () => {
  const { time, range, top } = flight(RUN, ROTATE)
  assert.ok(top > 5, `peak ${top.toFixed(1)} m`)
  assert.ok(time > 6, `aloft ${time.toFixed(1)} s`)
  assert.ok(range > 120, `range ${range.toFixed(0)} m`)
})

test('a steady glide at the horizon holds a hang glider ratio', () => {
  // Dropped from a height at a fair speed: the phugoid settles in a few tens of seconds.
  const g = launch(25, 0, 0)
  for (let t = 0; t < 60; t += DT) advance(g, 0, 0, false, DT)
  const ratio = g.lift / g.drag
  assert.ok(ratio > 10 && ratio < 16, `L/D ${ratio.toFixed(1)}`)
  assert.ok(Math.abs(loadFactor(g) - 1) < 0.05, `load ${loadFactor(g).toFixed(2)} g`)
})

test('the airbrake steepens the glide', () => {
  const [plain, braked] = [launch(25, 0, 0), launch(25, 0, 0)]
  for (let t = 0; t < 60; t += DT) {
    advance(plain, 0, 0, false, DT)
    advance(braked, 0, 0, true, DT)
  }
  assert.ok(braked.path < plain.path - 0.05)
})

test('looking aside banks the wing round toward the gaze', () => {
  const g = launch(25, 0, 0)
  for (let t = 0; t < 10; t += DT) advance(g, 0.05, 1, false, DT)
  assert.ok(Math.abs(g.heading - 1) < 0.1, `heading ${g.heading.toFixed(2)} rad`)
})

test('a frame of flight costs far less than the 16.7 ms frame budget', () => {
  const g = launch(RUN, JUMP, 0)
  const frames = 10_000
  const begun = performance.now()
  for (let i = 0; i < frames; i++) advance(g, 0.1, 0.5, false, DT)
  const each = (performance.now() - begun) / frames
  assert.ok(each < 0.05, `${(each * 1000).toFixed(1)} µs per frame`)
})
