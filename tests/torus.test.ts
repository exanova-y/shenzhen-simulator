// Periodic boundary conditions of the torus street: run with `pnpm test`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  apart,
  cellOf,
  confine,
  corners,
  fold,
  image,
  images,
  walls,
  wrap,
} from '../src/physics/torus.ts'
import type { Point, Street } from '../src/street/types.ts'

const street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
) as Street
const cell = cellOf(street)!
const [width, length] = cell.period
const inside = (p: Point) =>
  walls(cell).every(
    ({ normal, constant }) => normal[0] * p[0] + normal[1] * p[1] + constant >= -1e-6,
  )
const close = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6

test('wrapping is the identity inside a period and folds outside it', () => {
  assert.equal(wrap(10, 500), 10)
  assert.equal(wrap(251, 500), -249)
  assert.equal(wrap(-251, 500), 249)
})

test('the cell spans the map across and 360 m of the mall along it', () => {
  assert.equal(width, street.extent.width)
  assert.equal(length, 360)
  const ys = corners(cell).map(([, y]) => y)
  assert.ok(Math.max(...ys) < street.extent.length / 2, 'clear of the north edge')
  assert.ok(corners(cell).every(inside))
})

test('walking off the cell enters it at the opposite edge, one period back', () => {
  const [a, b, c, d] = corners(cell)
  const southEdge: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const northEdge: Point = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2]
  // The cell's first edge is its northern one: the axis runs north to south.
  const out: Point = [
    northEdge[0] + (0.5 * (northEdge[0] - southEdge[0])) / length,
    northEdge[1] + (0.5 * (northEdge[1] - southEdge[1])) / length,
  ]
  const back = confine(out, street.extent, cell)
  assert.ok(inside(back))
  assert.ok(Math.abs(Math.hypot(out[0] - back[0], out[1] - back[1]) - length) < 1e-6)
  const middle: Point = [(southEdge[0] + northEdge[0]) / 2, (southEdge[1] + northEdge[1]) / 2]
  assert.ok(close(confine(middle, street.extent, cell), middle))
})

test('on the flat map the walker is held at the edge', () => {
  assert.deepEqual(confine([300, -10], street.extent, null), [250, -10])
})

test('distance is to the nearest image across the seam', () => {
  // One cell along the axis.
  const [east, north] = images(cell).find(([e, n]) => Math.abs(Math.hypot(e, n) - length) < 1e-6)!
  assert.ok(apart(east - 3, 0, -north, cell) < 3 + 1e-6)
  assert.ok(apart(east, 0, -north, null) > 300)
})

test('the eight neighbouring copies are whole cells away, the cell first', () => {
  const offsets = images(cell)
  assert.deepEqual(offsets[0], [0, 0])
  for (const [e, n] of offsets.slice(1)) {
    const d = Math.hypot(e, n)
    assert.ok([width, length, Math.hypot(width, length)].some((p) => Math.abs(d - p) < 1e-6))
  }
})

test('the second copy of a plant in full detail is mostly dissolved, and every level is used inside the horizon', async () => {
  const { HORIZON } = await import('../src/physics/horizon.ts')
  const { DETAIL_RANGE_TORUS } = await import('../src/scene/lodPlants.ts')
  const [full, accented] = DETAIL_RANGE_TORUS
  // Its next copy is at least a period less its own distance away.
  const next = Math.min(width, length) - full
  const x = Math.min(1, (next - HORIZON.near) / (HORIZON.far - HORIZON.near))
  assert.ok(x * x * (3 - 2 * x) > 0.75, 'as the ink shader fades it')
  assert.ok(full < accented && accented < HORIZON.far)
})

test('a pedestrian walking past the end of the cell comes back in at the other end', () => {
  // Along the mall's axis, from just inside the cell's far end to just past it.
  const axis: Point = [Math.cos(cell.angle), Math.sin(cell.angle)]
  const at = (along: number): Point => [
    cell.origin[0] + axis[0] * along,
    cell.origin[1] + axis[1] * along,
  ]
  const end = cell.start + length
  const before = fold(at(end - 0.5), cell)
  const after = fold(at(end + 0.5), cell)
  assert.ok(inside(before) && inside(after))
  assert.ok(close(after, at(cell.start + 0.5)))
  // Drawn a whole cell apart, but one metre apart the short way round: a step, not a leap.
  const step = image(cell, [after[0] - before[0], after[1] - before[1]])
  assert.ok(Math.abs(Math.hypot(...step) - 1) < 1e-6)
  assert.ok(close(fold(at(end - 0.5), null), at(end - 0.5)))
})
