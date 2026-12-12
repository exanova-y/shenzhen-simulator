// Walks the real street's relief: run with `pnpm test`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Relief, STEP } from '../src/physics/collision.ts'
import { stepVertical, type Vertical } from '../src/physics/motion.ts'
import { relief } from '../src/physics/relief.ts'
import { crowd } from '../src/street/crowd.ts'
import { BED, plant } from '../src/street/greenery.ts'
import { contains } from '../src/street/polygon.ts'
import type { Point, Street } from '../src/street/types.ts'
import { canal, WATER_DEPTH } from '../src/street/water.ts'

const street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
) as Street
const world = new Relief(relief(street))
const water = canal(street)
const { beds, plants } = plant(street)

const toward = (from: Point, angle: number, distance: number): Point => [
  from[0] + Math.cos(angle) * distance,
  from[1] + Math.sin(angle) * distance,
]
/** Walk `distance` metres from `from` in direction `angle`, in 0.1 m frames. */
function walk(from: Point, angle: number, distance: number, feet: number): Point {
  let p = from
  for (let d = 0; d < distance; d += 0.1) p = world.slide(p, ...delta(angle, 0.1), feet)
  return p
}
const delta = (angle: number, length: number): [number, number] => [
  Math.cos(angle) * length,
  Math.sin(angle) * length,
]

test('the walk starts on open paving', () => {
  const start: Point = [9.5, -140]
  assert.equal(world.blocked(start, 0), false)
  assert.equal(world.floor(start, 0), 0)
})

test('a planter stops a walker but not a jumper, who lands on it', () => {
  const bed = beds[0]
  const across = bed.angle + Math.PI / 2
  const outside = toward(bed.center, across, bed.width / 2 + 1)
  const ring = relief(street).find((s) => s.top === BED.height && contains(s.ring, bed.center))!
  const walked = walk(outside, across + Math.PI, 3, 0)
  assert.equal(contains(ring.ring, walked), false, 'walked into the planter')
  const jumped = walk(outside, across + Math.PI, 3, 0.3)
  assert.equal(contains(ring.ring, jumped), true, 'jumped clear over the kerb')
  assert.equal(world.floor(jumped, 0.3), BED.height)
})

test('stepping off a planter falls to the paving under gravity', () => {
  const v: Vertical = { height: BED.height, velocity: 0, flying: false, floor: 0 }
  let t = 0
  while (v.height > 0) {
    stepVertical(v, 0, 1 / 240)
    t += 1 / 240
  }
  // h = ½gt²  →  t = √(2h/g) ≈ 0.32 s
  assert.ok(Math.abs(t - Math.sqrt((2 * BED.height) / 9.81)) < 0.01)
})

test('the canal is sunk; climbing out of it needs a jump', () => {
  const [left, right] = water.banks
  const i = Math.floor(left.length / 2)
  const middle: Point = [(left[i][0] + right[i][0]) / 2, (left[i][1] + right[i][1]) / 2]
  assert.equal(world.floor(middle, 0), -WATER_DEPTH)
  const bank = Math.atan2(left[i][1] - middle[1], left[i][0] - middle[0])
  const basin = water.basins[0]
  assert.equal(
    contains(basin, walk(middle, bank, 8, -WATER_DEPTH)),
    true,
    'waded out without a jump',
  )
  assert.equal(
    contains(basin, walk(middle, bank, 8, -WATER_DEPTH + 0.5)),
    false,
    'jump did not clear the edge',
  )
})

test('a footbridge is a step up, and carries the walker across', () => {
  const bridge = water.bridges[0]
  assert.ok(bridge, 'expected a bridge')
  assert.equal(world.floor(bridge.center, 0), 0.24)
  assert.ok(0.24 <= STEP)
  const across = bridge.angle + Math.PI / 2
  const from = toward(bridge.center, across, -(bridge.span / 2 + 1))
  const to = walk(from, across, bridge.span + 2, 0)
  assert.ok(Math.hypot(to[0] - from[0], to[1] - from[1]) > bridge.span + 1.5)
})

test('tree trunks and buildings are walls', () => {
  const tree = plants.find((p) => p.species === 'banyan')!
  const [x, y] = tree.position
  const stopped = walk([x - 3, y], 0, 6, 0)
  assert.ok(stopped[0] < x, 'walked through a banyan')

  const building = street.buildings.find((b) => b.height > 20)!
  const [a, b] = building.footprint
  const mid: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const normal = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2
  // Whichever side of the edge is outside, walking from it towards the edge must stop short.
  const outward = contains(building.footprint, toward(mid, normal, 0.5)) ? normal + Math.PI : normal
  const end = walk(toward(mid, outward, 2), outward + Math.PI, 4, 0)
  assert.equal(contains(building.footprint, end), false, 'walked into a building')
})

test('walking into the canal drops you in, and you cannot walk out the far side', () => {
  const [left, right] = water.banks
  const i = Math.floor(left.length / 2)
  const angle = Math.atan2(right[i][1] - left[i][1], right[i][0] - left[i][0])
  // Start 1.5 m back from the left bank and walk 8 m straight across at 6 m/s.
  let p = toward(left[i], angle, -1.5)
  const v: Vertical = { height: 0, velocity: 0, flying: false, floor: 0 }
  for (let t = 0; t < 8 / 6; t += 1 / 60) {
    p = world.slide(p, ...delta(angle, 6 / 60), v.height)
    v.floor = world.floor(p, v.height)
    stepVertical(v, 0, 1 / 60)
  }
  assert.equal(v.height, -WATER_DEPTH, 'not standing in the water')
  assert.equal(contains(water.basins[0], p), true, 'walked out of the far side')
})

test('shrubs, topiary and hedges stop a walker standing on the planter', () => {
  const feet = BED.height
  const shrub = plants.find((p) => p.species === 'bougainvillea')!
  const hawthorn = plants.find((p) => p.species === 'rhaphiolepis')!
  for (const [x, y] of [shrub.position, hawthorn.position]) {
    const stopped = walk([x - 2, y], 0, 4, feet)
    assert.ok(stopped[0] < x - 0.5, 'walked through a shrub at ' + x.toFixed(1))
  }
  const hedge = beds.find((b) => b.kind === 'hedge')!
  // From the bed's end, along its length, into the lower tier; 1.2 m off the
  // centreline to miss the potted orange trees that stand on it.
  const end = toward(
    toward(hedge.center, hedge.angle, -(hedge.length / 2 - 0.4)),
    hedge.angle + Math.PI / 2,
    1.2,
  )
  const stopped = walk(end, hedge.angle, 3, feet)
  const into = Math.hypot(stopped[0] - end[0], stopped[1] - end[1])
  assert.ok(into < 1.2, 'walked into the hedge, ' + into.toFixed(2) + ' m')
})

test('the crowd is routed clear of planters, shrubs and trunks', () => {
  for (const { route } of crowd(street, world)) {
    for (let i = 1; i < route.length; i++) {
      const [a, b] = [route[i - 1], route[i]]
      for (let t = 0; t <= 1; t += 0.05) {
        const p: Point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
        assert.ok(!world.blocked(p, 0), `a pedestrian walks through something at ${p}`)
      }
    }
  }
})

test('feet are wet below the surface of the canal, dry on a bridge over it', () => {
  const [left, right] = water.banks
  const i = Math.floor(left.length / 2)
  const middle: Point = [(left[i][0] + right[i][0]) / 2, (left[i][1] + right[i][1]) / 2]
  assert.ok(world.wet(middle, -WATER_DEPTH))
  assert.ok(!world.wet(middle, 0))
  assert.ok(!world.wet(water.bridges[0].center, 0.24))
})

test('underfoot: paving is stone, a planter grass, a bridge deck wood', () => {
  assert.equal(world.material(water.bridges[0].center, 0.24), 'wood')
  assert.equal(world.material(beds[0].center, BED.height), 'grass')
  const [left] = water.banks
  const i = Math.floor(left.length / 2)
  const [a, b] = [left[i], left[i + 1]]
  // A metre out from the bank, away from the water, is paving.
  const out = Math.hypot(b[1] - a[1], b[0] - a[0])
  const p: Point = [a[0] - (b[1] - a[1]) / out, a[1] + (b[0] - a[0]) / out]
  const q: Point = [a[0] + (b[1] - a[1]) / out, a[1] - (b[0] - a[0]) / out]
  const dry = world.wet(p, -1) ? q : p
  assert.equal(world.material(dry, 0), 'stone')
})
