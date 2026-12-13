import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exclude, type Exclusion } from '../src/physics/excludedVolume.ts'
import { Taxis } from '../src/physics/taxis.ts'
import type { Point } from '../src/street/types.ts'

const rule = (fixed: Point[] = [], passable = (_p: Point) => true): Exclusion => ({
  radius: 0.7,
  fixed: fixed.map((at) => ({ at, radius: 0.35 })),
  cell: null,
  passable,
})
const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])

test('two overlapping octobots are pushed apart evenly, to touching', () => {
  const bots = [{ position: [0, 0] as Point }, { position: [0.5, 0] as Point }]
  exclude(bots, rule())
  assert.ok(Math.abs(gap(bots[0].position, bots[1].position) - 1.4) < 1e-6)
  assert.ok(Math.abs(bots[0].position[0] + 0.45) < 1e-6, 'each moved half the overlap')
})

test('an octobot steps out of a person, who does not move', () => {
  const person: Point = [0, 0]
  const bots = [{ position: [0.4, 0] as Point }]
  exclude(bots, rule([person]))
  assert.deepEqual(person, [0, 0])
  assert.ok(gap(bots[0].position, person) >= 1.05 - 1e-6)
})

test('a push into a wall is not made', () => {
  const bots = [{ position: [0.4, 0] as Point }]
  exclude(
    bots,
    rule([[0, 0]], ([x]) => x < 0.5),
  )
  assert.deepEqual(bots[0].position, [0.4, 0])
})

test('octobots crowding the same person never end up inside each other or them', () => {
  const taxis = new Taxis(
    [
      [-3, 0],
      [3, 0],
      [0, 3],
      [0, -3],
    ],
    8,
    0.7,
  )
  const world = { people: [[0, 0]] as Point[], cell: null, passable: () => true, wet: () => false }
  for (let t = 0; t < 30; t += 0.05) taxis.step(t, 0.05, world)
  taxis.bots.forEach((a, i) => {
    assert.ok(gap(a.position, [0, 0]) >= 1.05 - 1e-3, `octobot ${i} is clear of the person`)
    taxis.bots.slice(i + 1).forEach((b) => assert.ok(gap(a.position, b.position) >= 1.4 - 1e-3))
  })
})

test('the walker running into an octobot is remembered as a bump', () => {
  const taxis = new Taxis([[0.5, 0]], 8, 0.7)
  taxis.step(4, 0.05, {
    people: [],
    walker: [0, 0],
    cell: null,
    passable: () => true,
    wet: () => false,
  })
  assert.equal(taxis.bots[0].bumped, 4)
})

test('staying pressed against an octobot is one bump, not a new one every frame', () => {
  const taxis = new Taxis([[0.5, 0]], 8, 0.7)
  const world = { people: [], cell: null, passable: () => true, wet: () => false }
  for (let t = 4; t < 6; t += 0.05) {
    const [x] = taxis.bots[0].position
    taxis.step(t, 0.05, { ...world, walker: [x - 0.5, 0] as Point })
  }
  assert.equal(taxis.bots[0].bumped, 4)
})
