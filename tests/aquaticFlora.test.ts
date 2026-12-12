// The flooded street's water plants keep clear of walls, walkways and the canal. Run with `pnpm test`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Relief } from '../src/physics/collision.ts'
import { relief } from '../src/physics/relief.ts'
import { cellOf } from '../src/physics/torus.ts'
import { aquaticFlora, CLEAR } from '../src/street/aquaticFlora.ts'
import { boardwalks } from '../src/street/boardwalk.ts'
import { routes } from '../src/street/crowd.ts'
import { contains, distanceToLine } from '../src/street/polygon.ts'
import type { Point, Street } from '../src/street/types.ts'
import { WORLD } from '../src/street/world.ts'

const street: Street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
)
const ground = new Relief(relief(street))
const lanes = routes(street, ground)
const planks = boardwalks(lanes, cellOf(street)!, (p) => !ground.blocked(p, 0))
const flora = aquaticFlora(street, planks)
const closed = (ring: Point[]) => [...ring, ring[0]]

/** Every plant as a disc on the plan: where it stands and how far it reaches. */
const discs = [
  ...flora.pads.map((p) => ({ center: p.center, radius: p.radius })),
  ...flora.leaves.map((l) => ({ center: l.center, radius: l.radius })),
  ...flora.scapes.map((s) => ({ center: s.center, radius: 0.15 })),
  ...flora.reeds.map((r) => ({ center: r.center, radius: 0.1 })),
]

function clearOf(ring: Point[], margin: number) {
  const edge = closed(ring)
  const [xs, ys] = [ring.map((p) => p[0]), ring.map((p) => p[1])]
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  for (const { center, radius } of discs) {
    // Too far from the ring's bounding box to come near it: skipped, for speed.
    const [x, y] = center
    const reach = radius + margin + 0.01
    if (x < x0 - reach || x > x1 + reach || y < y0 - reach || y > y1 + reach) continue
    assert.ok(!contains(ring, center), `${center} inside`)
    const gap = distanceToLine(edge, center) - radius
    assert.ok(gap >= margin - 1e-6, `${center} ${gap.toFixed(2)} m from an edge`)
  }
}

test('hundreds of pads and leaves, in every kind', () => {
  assert.ok(flora.pads.length >= 300 && flora.pads.length <= 800, `${flora.pads.length} pads`)
  assert.ok(flora.leaves.length >= 150 && flora.leaves.length <= 450, `${flora.leaves.length}`)
  assert.ok(flora.scapes.some((s) => s.flower) && flora.scapes.some((s) => !s.flower))
  assert.ok(flora.pads.some((p) => p.bloom) && flora.reeds.length > 0)
})

test('the same on every load', () => {
  assert.deepEqual(aquaticFlora(street, planks), flora)
})

test('clear of every building', () => {
  for (const { footprint } of street.buildings) clearOf(footprint, CLEAR.building)
})

test('clear of every walkway', () => {
  for (const { ring } of planks) clearOf(ring, CLEAR.plank)
})

test('the canal left open for the boats', () => {
  for (const basin of WORLD.water.basins) clearOf(basin, 0)
})

test('within the slab, and pads never overlap', () => {
  const [hw, hl] = [street.extent.width / 2, street.extent.length / 2]
  for (const { center } of discs) assert.ok(Math.abs(center[0]) < hw && Math.abs(center[1]) < hl)
  const pads = flora.pads.toSorted((a, b) => a.center[0] - b.center[0])
  for (let i = 0; i < pads.length; i++)
    for (let j = i + 1; j < pads.length && pads[j].center[0] - pads[i].center[0] < 3.1; j++) {
      const [a, b] = [pads[i], pads[j]]
      const gap = Math.hypot(a.center[0] - b.center[0], a.center[1] - b.center[1])
      assert.ok(gap >= a.radius + b.radius, `pads overlap at ${a.center}`)
    }
})
