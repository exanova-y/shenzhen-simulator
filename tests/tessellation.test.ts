// Checks the paving stones laid on the real street: run with `pnpm test`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { contains } from '../src/street/polygon.ts'
import { COURSE, tessellate } from '../src/street/tessellation.ts'
import type { Point, Street } from '../src/street/types.ts'
import { canal } from '../src/street/water.ts'

const street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
) as Street
const { tiles, angle } = tessellate(street)
const axis = street.paths.find((path) => path.kind === 'axis')!
const origin = axis.line[0]
/** Distance across the mall from its axis, signed. */
const across = ([x, y]: Point) =>
  -Math.sin(angle) * (x - origin[0]) + Math.cos(angle) * (y - origin[1])
const area = (stone: 'pale' | 'dark') =>
  tiles.filter((t) => t.stone === stone).reduce((sum, t) => sum + t.along * t.across, 0)

test('the paving is mostly pale, with a fair share of dark', () => {
  const pale = area('pale')
  const dark = area('dark')
  assert.ok(pale > dark * 2, `pale ${pale.toFixed(0)} m², dark ${dark.toFixed(0)} m²`)
  assert.ok(dark > 2000, `dark ${dark.toFixed(0)} m²`)
})

test('pale slabs lie along the mall, dark tiles are square', () => {
  for (const tile of tiles) {
    const course = COURSE[tile.stone]
    // Whole stones, or pale half slabs where the bond meets an edge.
    const halves = tile.stone === 'pale' ? [course.along, course.along / 2] : [course.along]
    assert.ok(halves.some((along) => Math.abs(tile.along - along) < 1e-9))
    assert.ok(tile.across <= course.across + 1e-9)
  }
  assert.ok(COURSE.pale.along > COURSE.pale.across)
  const pale = tiles.filter((t) => t.stone === 'pale')
  const whole = pale.filter((t) => Math.abs(t.along - COURSE.pale.along) < 1e-9)
  assert.ok(whole.length > pale.length * 0.9, `${whole.length} of ${pale.length} whole`)
  assert.equal(COURSE.dark.across, COURSE.dark.along)
})

test('no stone lies in the water or off the paving', () => {
  const { basins } = canal(street)
  for (const { center } of tiles) {
    assert.ok(!basins.some((basin) => contains(basin, center)), `${center} is in the water`)
    assert.ok(
      street.surfaces.some((s) => contains(s.outline, center)),
      `${center} is off paving`,
    )
  }
})

test('the dark bands run along the mall either side of the axis', () => {
  for (const side of [-1, 1]) {
    const band = tiles.filter((t) => Math.abs(across(t.center) - side * 10.8) < 0.5)
    assert.ok(band.length > 100)
    assert.ok(band.every((t) => t.stone === 'dark'))
  }
})

test('no two stones overlap', () => {
  const seen = new Set<string>()
  for (const { center } of tiles) {
    const key = `${center[0].toFixed(3)},${center[1].toFixed(3)}`
    assert.ok(!seen.has(key), `two stones at ${key}`)
    seen.add(key)
  }
})
