// Climbing the street's trees: run with `pnpm test`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { ascents, climb } from '../src/physics/climb.ts'
import { Relief } from '../src/physics/collision.ts'
import { stepVertical, type Vertical } from '../src/physics/motion.ts'
import { relief } from '../src/physics/relief.ts'
import { plant } from '../src/street/greenery.ts'
import type { Point, Street } from '../src/street/types.ts'

const street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
) as Street
const world = new Relief(relief(street))
const { plants } = plant(street)
const DT = 1 / 60

/** One frame of the walk loop's vertical half: climb if on a trunk, else gravity. */
function frame(v: Vertical, at: Point, heading: Point, forward: number): void {
  v.floor = world.floor(at, v.height)
  if (!climb(v, at, world.grip(at, v.height), heading, forward, DT)) stepVertical(v, 0, DT)
}

/** Stands on the soil beside a tree's trunk, facing it. */
function beside(species: string) {
  const tree = plants.find((p) => p.species === species)!
  const [x, y, soil] = tree.position
  const at: Point = [x + 0.55, y]
  return {
    tree,
    at,
    heading: [-1, 0] as Point,
    v: { height: soil, velocity: 0, flying: false, floor: soil },
  }
}

test('holding W into a banyan climbs up into its boughs and stands there', () => {
  const { tree, at, heading, v } = beside('banyan')
  for (let t = 0; t < 10; t += DT) frame(v, at, heading, 1)
  const base = tree.position[2] + tree.height * 0.28
  assert.ok(v.height > base, `feet at ${v.height.toFixed(2)} m, crown from ${base.toFixed(2)} m`)
  // Let go: the boughs hold them up.
  for (let t = 0; t < 2; t += DT) frame(v, at, heading, 0)
  assert.ok(v.height > base && v.velocity === 0, 'standing in the crown')
  assert.equal(world.material(at, v.floor), 'foliage')
})

test('letting go halfway up clings; S climbs down to the ground', () => {
  const { tree, at, heading, v } = beside('camphor')
  for (let t = 0; t < 1; t += DT) frame(v, at, heading, 1)
  const held = v.height
  assert.ok(held > tree.position[2] + 1)
  for (let t = 0; t < 1; t += DT) frame(v, at, heading, 0)
  assert.equal(v.height, held, 'holding on, not falling')
  for (let t = 0; t < 5; t += DT) frame(v, at, heading, -1)
  assert.equal(v.height, tree.position[2], 'back on the soil')
})

test('walking past a trunk, or facing away, does not climb it', () => {
  const { tree, at, v } = beside('banyan')
  for (let t = 0; t < 1; t += DT) frame(v, at, [1, 0], 1)
  assert.equal(v.height, tree.position[2])
})

test('a crown overhead does not stop anyone walking beneath it', () => {
  for (const tree of plants.filter((p) => p.species === 'banyan' || p.species === 'palm')) {
    const [x, y, soil] = tree.position
    const under: Point = [x + 1.2, y]
    assert.ok(!world.blocked(under, soil), `blocked under a ${tree.species} at ${under}`)
  }
})

test('a climb is counted once when it leaves the ground, not every frame', () => {
  const { at, heading, v } = beside('banyan')
  const before = ascents.count
  for (let t = 0; t < 3; t += DT) frame(v, at, heading, 1)
  assert.equal(ascents.count, before + 1)
  // Down to the soil, then up again: a second climb.
  for (let t = 0; t < 6; t += DT) frame(v, at, heading, -1)
  for (let t = 0; t < 1; t += DT) frame(v, at, heading, 1)
  assert.equal(ascents.count, before + 2)
  // Walking past a trunk without pushing into it is not a climb.
  const { at: by, v: idle } = beside('camphor')
  for (let t = 0; t < 1; t += DT) frame(idle, by, [0, 1], 1)
  assert.equal(ascents.count, before + 2)
})
