// The scooter stream: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Relief } from '../src/physics/collision.ts'
import { jolt, wobble } from '../src/physics/jolt.ts'
import { Fleet, type Alarm } from '../src/physics/swerve.ts'
import { riders } from '../src/street/escooters.ts'
import type { Point } from '../src/street/types.ts'

const FRAME = 1 / 60
// One straight 200 m lane due east along y = 0, on open ground.
const LANE: Point[] = Array.from({ length: 41 }, (_, i) => [i * 5, 0])

function lone(): Fleet {
  const fleet = new Fleet(riders().slice(0, 1), [LANE], new Relief([]))
  return fleet
}

/** Steps the fleet for `seconds` against a viewer standing still at `at`; every alarm raised. */
function run(fleet: Fleet, seconds: number, at: Point | null, from = 0): Alarm[] {
  const heard: Alarm[] = []
  for (let t = from; t < from + seconds; t += FRAME) {
    heard.push(...fleet.step(t, FRAME, at && { position: at, velocity: [0, 0] }))
  }
  return heard
}

test('the stream never dries up: riders who finish a trip set off again', () => {
  const fleet = new Fleet(riders(), [LANE], new Relief([]))
  run(fleet, 120, null)
  assert.equal(fleet.scooters.length, riders().length)
  for (const s of fleet.scooters) {
    assert.ok(s.position[0] >= -1 && s.position[0] <= 201, `x ${s.position[0]}`)
    assert.ok(Math.abs(s.position[1]) < 2.5, `weaves within the lane, y ${s.position[1]}`)
  }
})

test('riders zigzag: they cross the lane centreline again and again', () => {
  const fleet = lone()
  let crossings = 0
  let side = Math.sign(fleet.scooters[0].position[1])
  for (let t = 0; t < 20; t += FRAME) {
    fleet.step(t, FRAME, null)
    const now = Math.sign(fleet.scooters[0].position[1])
    if (now && now !== side) crossings++
    if (now) side = now
  }
  assert.ok(crossings >= 4, `${crossings} crossings`)
})

test('someone in the way hears two honks and a shout once per approach, not every frame', () => {
  const fleet = lone()
  const s = fleet.scooters[0]
  // Stand a few metres ahead of the rider, on the lane, just off to one side of the weave.
  const ahead: Point = [s.position[0] + 25 * Math.sign(s.route[1][0] - s.route[0][0]), 0]
  const heard = run(fleet, 3, ahead)
  assert.equal(heard.filter((a) => a.kind === 'honk').length, 1, 'one honk event (it beeps twice)')
  assert.equal(heard.filter((a) => a.kind === 'shout').length >= 1, true)
})

test('nobody near: no horn', () => {
  assert.deepEqual(run(lone(), 10, [100, 80]), [])
})

test('a hit shakes the view for one second and stops the scooter', () => {
  jolt.at = -Infinity
  const fleet = lone()
  const s = fleet.scooters[0]
  run(fleet, 0.05, null)
  const heard = run(fleet, FRAME, s.position, 10)
  assert.equal(jolt.at, 10)
  assert.ok(
    heard.some((a) => a.kind === 'shout'),
    'the rider complains',
  )
  const parked = [...s.position]
  run(fleet, 0.5, null, 10.1)
  assert.deepEqual(fleet.scooters[0].position, parked, 'stalled after the hit')
  const shaken = wobble(10.3)
  assert.ok(Math.abs(shaken.roll) + Math.abs(shaken.pitch) > 0)
  assert.deepEqual(wobble(11.01), { roll: 0, pitch: 0 })
})

test('a rider overtaking a viewer walking its way honks but does not shout', () => {
  const fleet = lone()
  const s = fleet.scooters[0]
  const east = Math.sign(s.route[1][0] - s.route[0][0])
  const ahead: Point = [s.position[0] + 25 * east, 0]
  const heard: Alarm[] = []
  // Walking down the lane the rider's way at 1.2 m/s; the scooter is faster, so still closing.
  for (let t = 0; t < 3; t += FRAME)
    heard.push(...fleet.step(t, FRAME, { position: ahead, velocity: [1.2 * east, 0] }))
  assert.equal(heard.filter((a) => a.kind === 'honk').length, 1)
  assert.equal(heard.filter((a) => a.kind === 'shout').length, 0)
})
