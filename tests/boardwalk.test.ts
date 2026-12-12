// The flooded street (ink-v2): walkways, wading, alternation along the mall. Run with `pnpm test`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Relief } from '../src/physics/collision.ts'
import { STEP } from '../src/physics/collision.ts'
import { decked, planked } from '../src/physics/footing.ts'
import { relief } from '../src/physics/relief.ts'
import { cellOf, fold, seamsAlong } from '../src/physics/torus.ts'
import { alternation, variantAt } from '../src/street/alternation.ts'
import { boardwalks } from '../src/street/boardwalk.ts'
import { routes } from '../src/street/crowd.ts'
import { mooring } from '../src/street/inundation.ts'
import type { Street } from '../src/street/types.ts'
import { WORLD } from '../src/street/world.ts'

const street: Street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
)
const lanes = routes(street, new Relief(relief(street)))
const ground = new Relief(relief(street))
const cell = cellOf(street)!
const planks = boardwalks(lanes, cell, (p) => !ground.blocked(p, 0))
const decks = planked(planks)
const flooded = new Relief([...relief(street, true), ...decks])

test('every lane is decked, in stretches of several heights', () => {
  assert.ok(lanes.length > 0 && planks.length > lanes.length)
  const heights = new Set(planks.map((p) => p.top.toFixed(2)))
  assert.ok(heights.size >= 4, [...heights].join(' '))
  for (const p of planks) assert.ok(p.top > -0.6 && p.top <= 1.4 + 1e-9, `${p.top}`)
})

test('steps run down into the water at lane ends, a stride at a time', () => {
  const underwater = planks.filter((p) => p.top < 0)
  assert.ok(underwater.length > 0)
  // The lowest step of a flight is within a stride of the bed, so a wader can climb on.
  const lowest = Math.min(...planks.map((p) => p.top))
  assert.ok(lowest - -0.6 <= STEP, `${lowest}`)
})

test('walking a lane end to end never meets a rise taller than a stride', () => {
  for (const lane of lanes) {
    let feet = flooded.floor(lane[0], 2)
    for (let i = 1; i < lane.length; i++) {
      const [a, b] = [lane[i - 1], lane[i]]
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05)
      for (let k = 1; k <= n; k++) {
        const p: [number, number] = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]
        const next = flooded.floor(p, feet)
        assert.ok(next - feet <= STEP + 1e-9, `climbed ${next - feet} at ${p}`)
        feet = next
      }
    }
  }
})

test('off the walkways the street is water to wade through', () => {
  const open: [number, number] = [0, 240]
  assert.ok(!decks.some((d) => flooded.at(open).includes(d)))
  assert.ok(flooded.floor(open, 0) < -0.5)
  assert.ok(flooded.wet(open, flooded.floor(open, 0)))
})

test('the crowd is kept to the decks and stands at their height', () => {
  const footing = decked(new Relief(relief(street)), decks)
  const on = lanes[0][1]
  assert.ok(!footing.blocked(on, 0))
  assert.ok(footing.height(on) > 0)
  assert.ok(footing.blocked([0, 240], 0))
})

test('the vendors moor on the canal, clear of the bridges', () => {
  const berth = mooring(street, { ...WORLD.water, boats: WORLD.boats })
  assert.ok(berth)
  for (const bridge of WORLD.water.bridges)
    assert.ok(
      Math.hypot(bridge.center[0] - berth.center[0], bridge.center[1] - berth.center[1]) > 6,
    )
})

test('along the mall the streets take turns, and a seam crossed swaps them', () => {
  Object.assign(alternation, { home: 'flooded', alternating: true, crossed: false })
  try {
    assert.deepEqual([-1, 0, 1, 2].map(variantAt), ['paved', 'flooded', 'paved', 'flooded'])
    // Just short of the cell's far end, then a step past it: folded, the walker reappears at the near end.
    const along: [number, number] = [Math.cos(cell.angle), Math.sin(cell.angle)]
    const edge = cell.start + cell.period[1]
    const at = (d: number) =>
      fold([cell.origin[0] + along[0] * d, cell.origin[1] + along[1] * d], cell)
    assert.equal(Math.abs(seamsAlong(cell, at(edge - 0.2), at(edge + 0.2))), 1)
    assert.equal(seamsAlong(cell, at(100), at(101)), 0)
    alternation.crossed = true
    assert.equal(variantAt(0), 'paved')
  } finally {
    Object.assign(alternation, { home: 'paved', alternating: false, crossed: false })
  }
})

test('a pedestrian folded back into the cell finds a deck at the same height', () => {
  const footing = decked(new Relief(relief(street)), decks)
  let checked = 0
  for (const lane of lanes)
    for (const p of lane) {
      const folded = fold(p, cell)
      if (Math.hypot(folded[0] - p[0], folded[1] - p[1]) < 1) continue
      checked++
      const [here, there] = [footing.height(p), footing.height(folded)]
      assert.ok(Math.abs(here - there) < 1e-6, `${here} at ${p}, ${there} folded to ${folded}`)
      assert.ok(there > 0, `no deck under ${folded}`)
    }
  assert.ok(checked > 10, `${checked}`)
})
