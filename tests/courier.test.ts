// Delivery drones over the street: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  CRUISE,
  Dispatch,
  fly,
  landing,
  pad,
  plan,
  RANGE,
  site,
  zigzag,
  type Stop,
} from '../src/physics/courier.ts'
import type { Boat } from '../src/street/water.ts'

const bay = (x: number, y: number): Stop => ({ kind: 'bay', at: [x, y] })
const boat: Boat = { center: [0, 300], angle: Math.PI / 2, drift: 7 }

test('a route is a staircase: every leg runs due east or due north, ending on the stop', () => {
  const corners = zigzag([0, 0], [150, 200])
  assert.ok(corners.length >= 5, `only ${corners.length} corners`)
  assert.deepEqual(corners.at(-1)!.map(Math.round), [150, 200])
  for (let i = 1; i < corners.length; i++) {
    const [dx, dy] = [corners[i][0] - corners[i - 1][0], corners[i][1] - corners[i - 1][1]]
    assert.ok(Math.abs(dx) < 1e-9 || Math.abs(dy) < 1e-9, `leg ${i} is diagonal`)
  }
})

test('a flight dwells, climbs to cruise, holds 20 m between stops and lands', () => {
  const f = plan(bay(0, 0), bay(120, 80), 0)
  assert.equal(fly(f, 1).at[2], 0)
  const end = landing(f)
  for (let t = 13; t < end - 8; t += 0.5) assert.equal(fly(f, t).at[2], CRUISE)
  const down = fly(f, end)
  assert.deepEqual(down.at.map(Math.round), [120, 80, 0])
})

test('landing on a sampan meets it where it has drifted to', () => {
  const to: Stop = { kind: 'boat', boat, index: 0 }
  const f = plan(bay(0, 150), to, 0)
  const end = landing(f)
  const [x, y, z] = fly(f, end).at
  const [bx, by, bz] = pad(to, end)
  assert.ok(Math.hypot(x - bx, y - by, z - bz) < 1e-6)
})

test('dispatch keeps every trip within 500 m and lets sampans in now and then', () => {
  const bays = Array.from({ length: 40 }, (_, i) => bay((i % 8) * 90 - 300, Math.floor(i / 8) * 90))
  const dispatch = new Dispatch(bays, [{ kind: 'boat', boat, index: 0 }], 6, 3)
  let boats = 0
  for (let t = 0; t < 3000; t += 1) {
    dispatch.step(t)
    for (const f of dispatch.flights) {
      const [a, b] = [site(f.from), site(f.to)]
      assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) <= RANGE)
      if (f.to.kind === 'boat' && t === Math.floor(landing(f))) boats++
    }
  }
  assert.ok(boats > 0, 'no drone ever flew to the sampan')
})
