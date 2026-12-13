import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Vector3 } from 'three'
import { habitatFallback, plantLevels } from '../src/scene/lodPlants.ts'
import { SHRUBS } from '../src/street/species.ts'
import { WORLD } from '../src/street/world.ts'

const trees = WORLD.plants.filter(({ species }) => !SHRUBS.includes(species))
const cell = {
  origin: [0, 0] as [number, number],
  angle: 0,
  start: 36,
  period: [500, 360] as [number, number],
}

test('every street tree can switch from its habitat fallback to LOD 2 in Auto', () => {
  assert.ok(trees.length)
  for (const tree of trees) {
    const [x, y, z] = tree.position
    const eye = new Vector3(x, z + 1.7, -y)
    assert.ok(habitatFallback(tree.species, 'auto', true))
    assert.deepEqual(plantLevels([tree], 'auto', eye, cell, false), [1])
    assert.deepEqual(plantLevels([tree], 'auto', eye, cell, true), [2])
    eye.x += 65
    assert.deepEqual(plantLevels([tree], 'auto', eye, cell, true), [1])
    assert.deepEqual(plantLevels([tree], 'auto', eye, null, true), [2])
    eye.x = x + 359
    assert.deepEqual(plantLevels([tree], 'auto', eye, cell, true), [2])
    assert.deepEqual(plantLevels([tree], 'auto', eye, null, true), [0])
  }
})

test('the habitat fallback stays out of shrubs, flood, WebGPU and forced levels', () => {
  for (const species of [...SHRUBS, 'mangrove' as const])
    assert.equal(habitatFallback(species, 'auto', true), false)
  assert.equal(habitatFallback('banyan', 'auto', false), false)
  for (const detail of [0, 1, 2] as const)
    assert.equal(habitatFallback('banyan', detail, true), false)
})
