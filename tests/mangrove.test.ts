// The flooded street's trees: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mangroves } from '../src/street/inundation.ts'
import { HABIT, SHRUBS } from '../src/street/species.ts'
import { WATER_LEVEL } from '../src/street/water.ts'
import { WORLD } from '../src/street/world.ts'

test('every tree of the paved street becomes a mangrove in the water; no shrub does', () => {
  const trees = WORLD.plants.filter((p) => !SHRUBS.includes(p.species))
  const flooded = mangroves(WORLD.plants)
  assert.equal(flooded.length, trees.length)
  const [low, high] = HABIT.mangrove.height
  for (const [i, tree] of flooded.entries()) {
    assert.equal(tree.species, 'mangrove')
    assert.equal(tree.position[2], WATER_LEVEL)
    assert.deepEqual(tree.position.slice(0, 2), trees[i].position.slice(0, 2))
    assert.ok(tree.height >= low && tree.height <= high, `height ${tree.height}`)
  }
})
