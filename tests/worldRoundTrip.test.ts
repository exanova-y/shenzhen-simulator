// The world made into Blender objects and read straight back must come back as it was, so
// an untouched .blend writes an unchanged world.json.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import type { World } from '../src/street/world.ts'
import { things } from '../scripts/worldObjects.ts'
import { world } from '../scripts/worldRecords.ts'

const WORLD = JSON.parse(
  readFileSync(new URL('../src/street/world.json', import.meta.url), 'utf8'),
) as World
/** Paths where two worlds differ: numbers by more than a micrometre (the trigonometry of
 * turning a bay's wall back into vectors is not exact), anything else at all. */
function differences(a: unknown, b: unknown, path = 'world'): string[] {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) > 1e-6 ? [path] : []
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)])
    return [...keys].flatMap((k) =>
      differences(
        (a as Record<string, unknown>)[k],
        (b as Record<string, unknown>)[k],
        `${path}.${k}`,
      ),
    )
  }
  return a === b ? [] : [path]
}

test('an untouched world comes back unchanged', () => {
  assert.deepEqual(differences(world(things(WORLD), WORLD), WORLD), [])
})

test('a moved and turned shack carries only its own place', () => {
  const built = things(WORLD)
  const shack = built.find((t) => t.kind === 'shacks')!
  shack.location = [shack.location[0] + 2, shack.location[1], shack.location[2]]
  shack.rotation += 0.5
  const back = world(built, WORLD)
  const [before, after] = [WORLD.shacks[0], back.shacks[0]]
  assert.ok(Math.abs(after.centre[0] - before.centre[0] - 2) < 1e-9)
  assert.ok(Math.abs(after.angle - before.angle - 0.5) < 1e-9)
  assert.equal(after.deck, before.deck)
  assert.equal(after.building, before.building)
})

test('a solar row moved takes its mast and battery with it', () => {
  const built = things(WORLD)
  const row = built.find((t) => t.kind === 'solar')!
  row.location = [row.location[0], row.location[1] + 3, row.location[2]]
  const [before, after] = [WORLD.solar[0], world(built, WORLD).solar[0]]
  assert.ok(Math.abs(after.mast[1] - before.mast[1] - 3) < 1e-9)
  assert.ok(Math.abs(after.cell[1] - before.cell[1] - 3) < 1e-9)
})

test('a duplicated plant is a new plant; a deleted bed is gone', () => {
  const built = things(WORLD)
  const plant = built.find((t) => t.kind === 'plants')!
  const bed = built.findIndex((t) => t.kind === 'beds')
  built.push({ ...plant, location: [0, 0, 0] })
  built.splice(bed, 1)
  const back = world(built, WORLD)
  assert.equal(back.plants.length, WORLD.plants.length + 1)
  assert.equal(back.beds.length, WORLD.beds.length - 1)
})
