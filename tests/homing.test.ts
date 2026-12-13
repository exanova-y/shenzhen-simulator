// Flying to the beacon the way it was aimed: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { beacon, home, launch } from '../src/physics/homing.ts'
import { stepVertical } from '../src/physics/motion.ts'
import type { Cell } from '../src/physics/torus.ts'

// A cell 200 m across (east) and 360 m along (north).
const cell: Cell = { origin: [0, 0], angle: Math.PI / 2, start: 0, period: [200, 360] }
const body = () => ({ height: 0, velocity: 0, flying: false, floor: 0 })

test('a mark aimed the long way round is flown to that way, not by the nearest copy', () => {
  // 150 m east is 50 m west by the wrap; it was aimed east, so east it goes.
  Object.assign(beacon, {
    height: 0,
    normal: [0, 0, 1],
    target: [150, 0],
    from: [0, 0],
    offset: [150, 0],
  })
  const flight = launch([0, 0], body(), cell)!
  assert.deepEqual(flight.offset, [150, 0])
})

test('steps taken after marking are taken off, and it lands where it was aimed', () => {
  Object.assign(beacon, {
    height: 0,
    normal: [0, 0, 1],
    target: [150, 0],
    from: [0, 0],
    offset: [150, 0],
  })
  const v = body()
  const flight = launch([10, 5], v, cell)!
  assert.deepEqual(flight.offset, [140, -5])
  let at = flight.from
  while (flight.t < 1) at = home(flight, v, 0.1)
  assert.deepEqual(at, [150, 0])
  assert.equal(beacon.target, null)
})

test('the gaze rises toward a mark across the cylinder, then lands level along the way flown', async () => {
  const { inhabit } = await import('../src/physics/bend.ts')
  inhabit('oneill')
  // The mall runs north (angle π/2), so 360 m east is 360 m across (1.5 rad round the 240 m tube): far up the wall,
  // about 43° above level from the ground.
  Object.assign(beacon, {
    height: 0,
    normal: [0, 0, 1],
    target: [100, 0],
    from: [0, 0],
    offset: [360, 0],
  })
  const v = body()
  const flight = launch([0, 0], v, cell)!
  const [yaw, pitch] = [{ current: 0 }, { current: 0 }]
  let highest = 0
  while (flight.t < 1) {
    home(flight, v, 1 / 60, yaw, pitch)
    highest = Math.max(highest, pitch.current)
  }
  assert.ok(highest > 0.6, `looked up only ${highest} rad`)
  // Heading east, three.js yaw −π/2; level again on landing.
  assert.ok(Math.abs(yaw.current + Math.PI / 2) < 0.05, `yaw ${yaw.current}`)
  assert.ok(Math.abs(pitch.current) < 0.1, `pitch ${pitch.current}`)
  inhabit('torus')
})

test('a flight to a wall ends in the air, and gravity takes over from there', () => {
  Object.assign(beacon, {
    target: [40, 0],
    height: 30,
    normal: [-1, 0, 0],
    from: [0, 0],
    offset: [39.4, 0],
  })
  const v = body()
  const flight = launch([0, 0], v, cell)!
  while (flight.t < 1) home(flight, v, 0.1)
  assert.ok(Math.abs(v.height - 30) < 1e-9 && !v.flying && v.velocity === 0)
  stepVertical(v, 0, 0.1)
  assert.ok(v.height < 30 && v.velocity < 0, 'falls')
})
