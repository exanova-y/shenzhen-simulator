// Cicadas in the trees, crickets in the shrubs: run with `pnpm test`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { chorus, CICADA, CRICKET, singers } from '../src/acoustics/chorus.ts'
import { cellOf } from '../src/physics/torus.ts'
import { plant } from '../src/street/greenery.ts'
import type { Street } from '../src/street/types.ts'

const street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
) as Street
const cell = cellOf(street)
const planting = plant(street)
const { cicadas, crickets } = singers(planting)
/** A standing walker's eye in three.js axes, at street (x, y). */
const eye = (x: number, y: number, up = 1.6) => ({ x, y: up, z: -y })

test('every avenue tree holds cicadas and every bed and kumquat crickets', () => {
  const shrubs = [
    'orange',
    'bougainvillea',
    'pyrrosia',
    'rhaphiolepis',
    'ixora',
    'ixoraYellow',
    'ixoraPurple',
  ]
  const trees = planting.plants.filter((p) => !shrubs.includes(p.species))
  assert.equal(cicadas.length, trees.length)
  const pots = planting.plants.filter((p) => p.species === 'orange').length
  assert.equal(crickets.length, planting.beds.length + pots)
})

test('cicadas are loud under a tree and fade with distance', () => {
  const [x, y] = cicadas[0].at
  const under = chorus(cicadas, CICADA, eye(x + 1, y), 0, cell).level
  assert.ok(under > 0.3, `under a tree: ${under}`)
  // Walking away from the tree across the aisle, the chorus thins.
  const levels = [5, 10, 20].map((d) => chorus([cicadas[0]], CICADA, eye(x + d, y), 0, cell).level)
  assert.ok(levels[0] > levels[1] && levels[1] > levels[2], levels.join(' > '))
  assert.equal(chorus([cicadas[0]], CICADA, eye(x + 40, y), 0, cell).level, 0)
})

test('crickets sing along a whole bed, not just its middle, and only nearby', () => {
  const bed = planting.beds[0]
  const [c, s] = [Math.cos(bed.angle), Math.sin(bed.angle)]
  const end = (u: number) => eye(bed.center[0] + u * c, bed.center[1] + u * s)
  const one = singers({ ...planting, beds: [bed], plants: [] }).crickets
  const middle = chorus(one, CRICKET, end(0), 0, cell).level
  const tip = chorus(one, CRICKET, end(bed.length / 2 - 0.5), 0, cell).level
  assert.ok(tip > 0.9 * middle, `${tip} at the end vs ${middle} in the middle`)
  // Ten metres off the side of the bed, they are nearly gone; 13 m, gone.
  const off = (d: number) => eye(bed.center[0] - s * d, bed.center[1] + c * d)
  assert.ok(chorus(one, CRICKET, off(10), 0, cell).level < 0.05)
  assert.equal(chorus(one, CRICKET, off(13), 0, cell).level, 0)
})

test('a tree to the east is heard on the right facing north, the left facing south', () => {
  const [x, y] = cicadas[0].at
  const north = chorus([cicadas[0]], CICADA, eye(x - 6, y), 0, cell)
  const south = chorus([cicadas[0]], CICADA, eye(x - 6, y), Math.PI, cell)
  assert.ok(north.pan > 0.9, `facing north: ${north.pan}`)
  assert.ok(south.pan < -0.9, `facing south: ${south.pan}`)
})

test('the chorus is heard across the seam of the torus', () => {
  assert.ok(cell)
  const [x, y] = cicadas[0].at
  const [c, s] = [Math.cos(cell.angle), Math.sin(cell.angle)]
  const along = cell.period[1]
  // The same place one cell further along the mall hears the same chorus.
  const here = chorus(cicadas, CICADA, eye(x + 3, y), 0.4, cell)
  const there = chorus(cicadas, CICADA, eye(x + 3 + along * c, y + along * s), 0.4, cell)
  assert.ok(Math.abs(here.level - there.level) < 1e-9 && Math.abs(here.pan - there.pan) < 1e-9)
})
