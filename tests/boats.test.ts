// Boats keep to their own water and to the torus's cell: run with `pnpm test`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { cellOf, inside } from '../src/physics/torus.ts'
import { contains } from '../src/street/polygon.ts'
import type { Point, Street } from '../src/street/types.ts'
import { canal } from '../src/street/water.ts'
import type { Boat } from '../src/street/water.ts'

const street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
) as Street
const cell = cellOf(street)!
// The hull's outline in Sampan.tsx, bow towards +x.
const HULL: Point[] = [
  [-2.1, 0],
  [-1.5, 0.6],
  [1.2, 0.65],
  [2.3, 0],
  [1.2, -0.65],
  [-1.5, -0.6],
]

/** Every corner of the hull at every tenth of the boat's wander, as Sampan moves it. */
function sweep(boat: Boat): Point[] {
  const [c, s] = [Math.cos(boat.angle), Math.sin(boat.angle)]
  const points: Point[] = []
  for (let k = -10; k <= 10; k++) {
    const travel = (boat.drift * k) / 10
    const [x, y] = [boat.center[0] + c * travel, boat.center[1] + s * travel]
    for (const [u, v] of HULL) points.push([x + c * u - s * v, y + s * u + c * v])
  }
  return points
}

test('three boats, each wandering within one basin and inside the cell', () => {
  const water = canal(street, (p) => inside(cell, p))
  assert.equal(water.boats.length, 3)
  for (const boat of water.boats) {
    const home = water.basins.filter((basin) => contains(basin, boat.center))
    assert.equal(home.length, 1)
    for (const p of sweep(boat)) {
      assert.ok(contains(home[0], p), `hull leaves its basin at ${p}`)
      assert.ok(inside(cell, p), `hull crosses the seam at ${p}`)
    }
    assert.ok(boat.drift >= 3, `a boat with room to move: ${boat.drift} m`)
  }
})

test('Jensen is still aboard the lake boat', () => {
  const { boats } = canal(street, (p) => inside(cell, p))
  assert.equal(boats.filter((b) => b.passengers?.includes('jensen')).length, 1)
})
