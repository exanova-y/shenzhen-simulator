// Scooter trips of 250 ± 50 m, lane to lane, and honks at walkers: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Relief } from '../src/physics/collision.ts'
import type { Viewer } from '../src/physics/contact.ts'
import { onward, TRIP } from '../src/physics/itinerary.ts'
import { Fleet, type Scooter } from '../src/physics/swerve.ts'
import { riders } from '../src/street/escooters.ts'
import type { Point } from '../src/street/types.ts'

const FRAME = 1 / 60
const line = (from: number, to: number, y = 0): Point[] =>
  Array.from({ length: Math.round(Math.abs(to - from) / 5) + 1 }, (_, i) => [
    from + i * 5 * Math.sign(to - from),
    y,
  ])

test('every trip after the first is 250 ± 50 m, then the scooter is replaced', () => {
  // A 2 km lane: long enough that lanes running out never ends a trip.
  const fleet = new Fleet(riders().slice(0, 1), [line(0, 2000)], new Relief([]))
  const trips: number[] = []
  let current: Scooter = fleet.scooters[0]
  let ridden = 0
  for (let t = 0; t < 600; t += FRAME) {
    fleet.step(t, FRAME, null)
    const s = fleet.scooters[0]
    if (s !== current) {
      trips.push(ridden)
      ;[current, ridden] = [s, 0]
    }
    ridden += s.speed * FRAME
  }
  // The first trip started part-way through.
  const whole = trips.slice(1)
  assert.ok(whole.length >= 5, `${whole.length} trips`)
  for (const metres of whole) {
    assert.ok(metres >= TRIP[0] - 1 && metres <= TRIP[1] + 1, `${metres.toFixed(1)} m`)
  }
})

test('a lane that runs out leads on to the next lane ahead, across the gap', () => {
  const first = line(0, 100)
  const next = line(110, 300)
  assert.deepEqual(onward([first, next], first), [[100, 0], ...next])
  // Not back down a lane alongside that runs the other way.
  assert.deepEqual(onward([first, line(300, 110, 3)], first)[1], [110, 3])
})

test('with no lane ahead, the rider turns round', () => {
  const lane = line(0, 60)
  assert.deepEqual(onward([lane], lane), lane.toReversed())
  const fleet = new Fleet(riders().slice(0, 1), [lane], new Relief([]))
  for (let t = 0; t < 40; t += FRAME) {
    fleet.step(t, FRAME, null)
    const [x] = fleet.scooters[0].position
    assert.ok(x > -1 && x < 61, `x ${x}`)
  }
})

test('a walker in the way gets a honk, heard by a viewer nearby, but no shout', () => {
  const lane = line(0, 400)
  let walker: Viewer = { position: [1000, 1000], velocity: [0, 0] }
  const fleet = new Fleet(riders().slice(0, 1), [lane], new Relief([]), () => [walker])
  const s = fleet.scooters[0]
  const ahead = Math.sign(s.route[1][0] - s.route[0][0])
  walker = { position: [s.position[0] + 20 * ahead, 0], velocity: [0, 0] }
  // The viewer stands well clear of the lane, close enough to hear.
  const viewer: Viewer = { position: [s.position[0], 30], velocity: [0, 0] }
  const heard = []
  for (let t = 0; t < 3; t += FRAME) heard.push(...fleet.step(t, FRAME, viewer))
  assert.equal(heard.filter((a) => a.kind === 'honk').length, 1, 'one honk per approach')
  assert.equal(heard.filter((a) => a.kind === 'shout').length, 0, 'walkers are not shouted at')
})

test('a walker off the lane gets no honk', () => {
  const walker: Viewer = { position: [100, 40], velocity: [0, 0] }
  const fleet = new Fleet(riders().slice(0, 1), [line(0, 400)], new Relief([]), () => [walker])
  const heard = []
  for (let t = 0; t < 20; t += FRAME)
    heard.push(...fleet.step(t, FRAME, { position: [100, 30], velocity: [0, 0] }))
  assert.deepEqual(heard, [])
})
