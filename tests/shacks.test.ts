import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { furniture, within } from '../src/physics/enclosure.ts'
import { cellOf, inside } from '../src/physics/torus.ts'
import { arrays, masts, row } from '../src/street/ziplineSolarCells.ts'
import { rectangle } from '../src/street/plotter.ts'
import { surface } from '../src/street/buildingSections.ts'
import { contains } from '../src/street/polygon.ts'
import { ropeways } from '../src/street/zipline.ts'
import { COUNT, lot, SHACK, shacks } from '../src/street/shacks.ts'
import type { Point, Street } from '../src/street/types.ts'

const street: Street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
)
const frame = cellOf(street)
const keep = frame ? (p: Point) => inside(frame, p, 5) : undefined
const spans = ropeways(street, keep)
const taken = [
  ...masts(spans),
  ...arrays(street, spans).map((r) => rectangle(r.centre, r.angle, ...row(r.panels))),
]
const plots = shacks(street, taken, keep)

test('five shacks, each on its own roof, wholly on the deck', () => {
  assert.equal(plots.length, COUNT)
  assert.equal(new Set(plots.map((s) => s.building)).size, COUNT)
  for (const s of plots) {
    const roof = street.buildings[s.building]
    assert.equal(s.deck, surface(roof))
    for (const corner of lot(s)) assert.ok(contains(roof.footprint, corner))
  }
})

test('no shack or its doorstep covers a mast or a solar row', () => {
  for (const s of plots) {
    const body = lot(s)
    for (const ring of taken) assert.ok(!ring.some((q) => contains(body, q)))
  }
})

test('the room is walkable: inside counts as enclosed, the doorway is open', () => {
  const solids = furniture(plots, [])
  const s = plots[0]
  const floor = s.deck + SHACK.floor
  assert.ok(within(plots, s.centre, floor))
  assert.equal(within(plots, s.centre, s.deck + 10), null)
  // Standing in the doorway, below the lintel, nothing solid reaches the walker's chest.
  const step = 0.05 + SHACK.depth / 2
  const doorway: Point = [
    s.centre[0] - (SHACK.width / 4) * Math.cos(s.angle) + step * Math.sin(s.angle),
    s.centre[1] - (SHACK.width / 4) * Math.sin(s.angle) - step * Math.cos(s.angle),
  ]
  const chest = floor + 1.3
  const blocking = solids.filter(
    (x) => contains(x.ring, doorway) && x.top > chest && (x.bottom ?? -Infinity) < chest,
  )
  assert.equal(blocking.length, 0)
})
