// Listens to the real street's sound field: run with `pnpm test`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { AUDIBLE, falloff, field, level } from '../src/acoustics/field.ts'
import { plant } from '../src/street/planting.ts'
import type { Point, Street } from '../src/street/types.ts'
import { canal } from '../src/street/water.ts'

const street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
) as Street
const sources = field(street)
const [left, right] = canal(street).banks
const i = Math.floor(left.length / 2)
const middle: Point = [(left[i][0] + right[i][0]) / 2, (left[i][1] + right[i][1]) / 2]
const NORTH = 0
const SOUTH = Math.PI

const nearest = (points: { at: Point }[], p: Point) =>
  Math.min(...points.map(({ at }) => Math.hypot(at[0] - p[0], at[1] - p[1])))

test('fall-off is full at the source and silent at the audible range', () => {
  assert.equal(falloff(0), 1)
  assert.equal(falloff(AUDIBLE), 0)
  assert.ok(falloff(10) > falloff(40))
})

test('standing in the canal, the water is loud', () => {
  assert.ok(level(sources, 'water', middle, NORTH).gain > 0.9)
})

test('far from any water, it is silent', () => {
  const corner: Point = [-240, 240]
  assert.ok(nearest(sources.water, corner) > AUDIBLE, 'corner is not far enough from water')
  assert.equal(level(sources, 'water', corner, NORTH).gain, 0)
})

test('water to the west is heard in the left ear facing north, the right facing south', () => {
  // 6 m east of the canal's middle: the canal runs north–south here.
  const east: Point = [middle[0] + 6, middle[1]]
  assert.ok(level(sources, 'water', east, NORTH).pan < -0.3)
  assert.ok(level(sources, 'water', east, SOUTH).pan > 0.3)
})

test('leaves rustle louder under the trees than out on the paving', () => {
  const banyan = plant(street).plants.find((p) => p.species === 'banyan')!
  const under: Point = [banyan.position[0] + 1, banyan.position[1]]
  const near = level(sources, 'leaves', under, NORTH).gain
  const corner: Point = [-240, 240]
  assert.ok(near > 0.6, `only ${near.toFixed(2)} under a banyan`)
  // The rustle must swell near a tree, not sit flat along the whole mall.
  const aisle = level(sources, 'leaves', [under[0] - 9, under[1]], NORTH).gain
  assert.ok(near - aisle > 0.1, `under ${near.toFixed(2)} vs aisle ${aisle.toFixed(2)}`)
  assert.ok(nearest(sources.leaves, corner) > AUDIBLE, 'corner is not far enough from plants')
  assert.equal(level(sources, 'leaves', corner, NORTH).gain, 0)
})
