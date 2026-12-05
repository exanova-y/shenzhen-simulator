// Nothing planted or dug is cut open by the torus's seams: run with `pnpm test`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { cellOf, exit, inside } from '../src/physics/torus.ts'
import { FLORA } from '../src/scene/flora.ts'
import { enclose, INSET } from '../src/street/torusClosure.ts'
import { BED, plant } from '../src/street/greenery.ts'
import { contains } from '../src/street/polygon.ts'
import type { Street } from '../src/street/types.ts'
import { canal } from '../src/street/water.ts'

const street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
) as Street
const cell = cellOf(street)!
const { beds, plants } = plant(street)

test('every planter lies wholly inside the cell', () => {
  for (const { center, angle, length, width } of beds) {
    const [c, s] = [Math.cos(angle), Math.sin(angle)]
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        const [a, b] = [(u * length) / 2, (v * width) / 2]
        assert.ok(inside(cell, [center[0] + c * a - s * b, center[1] + s * a + c * b]))
      }
    assert.ok(length <= BED.length)
  }
})

test("every plant's crown stays inside the cell", () => {
  for (const { species, position, height } of plants)
    assert.ok(inside(cell, [position[0], position[1]], height * FLORA[species].spread))
})

test('water reaching a seam runs on to it on both sides', () => {
  // Along the axis, 1 m inside each of the two seams the canal crosses: water on both.
  const { origin, angle, start, period } = cell
  const at = (along: number): [number, number] => [
    origin[0] + Math.cos(angle) * along,
    origin[1] + Math.sin(angle) * along,
  ]
  const { basins } = canal(street)
  const wet = (p: [number, number]) => basins.some((ring) => contains(ring, p))
  assert.equal(wet(at(start + 1)), wet(at(start + period[1] - 1)))
})

test('exit lands just past the edge', () => {
  const { origin, angle, start, period } = cell
  const dir: [number, number] = [Math.cos(angle), Math.sin(angle)]
  const from: [number, number] = [
    origin[0] + dir[0] * (start + period[1] - 2),
    origin[1] + dir[1] * (start + period[1] - 2),
  ]
  const p = exit(cell, from, dir, 4)
  assert.ok(!inside(cell, p))
  assert.ok(Math.hypot(p[0] - from[0], p[1] - from[1]) < 2.3)
})

test('buildings stop INSET short of every seam, or lie wholly outside the cell', () => {
  const closed = enclose(street)
  assert.equal(closed.buildings.length, street.buildings.length)
  for (const { footprint } of closed.buildings) {
    const out = footprint.filter((p) => !inside(cell, p, INSET - 1e-6))
    assert.ok(out.length === 0 || footprint.every((p) => !inside(cell, p)))
  }
})
