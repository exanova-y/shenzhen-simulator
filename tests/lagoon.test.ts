// The flooded street's open water (ink-v2): two promenades, floating gardens, giant lotus.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Relief } from '../src/physics/collision.ts'
import { relief } from '../src/physics/relief.ts'
import { cellOf, locate } from '../src/physics/torus.ts'
import { boardwalks, shorefronts } from '../src/street/boardwalk.ts'
import { routes } from '../src/street/crowd.ts'
import { mangroves } from '../src/street/inundation.ts'
import { lagoon } from '../src/street/lagoon.ts'
import type { Point } from '../src/street/types.ts'
import type { Street } from '../src/street/types.ts'
import { WORLD } from '../src/street/world.ts'

const street: Street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
)
const ground = new Relief(relief(street))
const cell = cellOf(street)!
const lanes = shorefronts(routes(street, ground), cell)
const planks = boardwalks(lanes, cell, (p) => !ground.blocked(p, 0))
// As the app places them (scene/streetMechanics.ts): clear of the trees left standing in the water.
const trunks = mangroves(WORLD.plants).map((p): Point => [p.position[0], p.position[1]])
const water = lagoon(street, planks, WORLD.water.basins, cell, trunks)
const flooded = new Relief(relief(street, true))

test('only the shopfront promenades are kept, on both sides of the water', () => {
  const sides = lanes.map((line) => Math.sign(locate(cell, line[Math.floor(line.length / 2)])[0]))
  assert.ok(lanes.length >= 2)
  assert.ok(sides.includes(1) && sides.includes(-1))
})

test('gardens and lotus float on the open water, apart and off the walkways', () => {
  assert.ok(water.gardens.length >= 4, `${water.gardens.length} gardens`)
  assert.ok(water.lotuses.length >= 4, `${water.lotuses.length} lotus`)
  const discs = [...water.gardens, ...water.lotuses]
  for (const [i, a] of discs.entries()) {
    assert.ok(!flooded.blocked(a.center, 0), 'nothing stands where it floats')
    for (const b of discs.slice(i + 1))
      assert.ok(
        Math.hypot(a.center[0] - b.center[0], a.center[1] - b.center[1]) > a.radius + b.radius,
      )
  }
  assert.deepEqual(
    lagoon(street, planks, WORLD.water.basins, cell, trunks),
    water,
    'same every load',
  )
})
