import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BoxGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, Vector3 } from 'three'
import { WORLD } from '../src/street/world.ts'
import { streetPlants, studyTree, referenceTree } from '../src/rendering/default/camphorStudy.ts'
import { Relief } from '../src/physics/collision.ts'
import { relief } from '../src/physics/relief.ts'
import street from '../src/street/street.json' with { type: 'json' }
import type { Street } from '../src/street/types.ts'
import {
  closeTrunks,
  fillModel,
  litTree,
  standsFor,
  setTreeSlots,
} from '../src/rendering/default/treeBatches.ts'

test('the default study isolates the closest camphor to Alexey', () => {
  const [x, y] = WORLD.water.seats[0].position
  const trees = WORLD.plants.filter((p) => p.species === 'camphor')
  const distance = (p: (typeof trees)[number]) => Math.hypot(p.position[0] - x, p.position[1] - y)
  assert.ok(studyTree)
  assert.equal(distance(studyTree), Math.min(...trees.map(distance)))
  assert.equal(WORLD.plants.filter((p) => p === studyTree).length, 1)
})

test('the original twin stands on clear paving and has its own climbable trunk', () => {
  assert.ok(studyTree)
  const [x, y, z] = studyTree.position
  assert.equal(streetPlants.length, WORLD.plants.length + 1)
  assert.deepEqual(streetPlants.at(-1), { ...studyTree, position: [x, y + 6, z] })
  const original = new Relief(relief(street as Street))
  const pair = new Relief(relief(street as Street, false, streetPlants))
  assert.equal(original.blocked([x, y + 6], 0), false)
  assert.equal(pair.blocked([x, y + 6], 0), true)
  assert.ok(pair.grip([x + 0.4, y + 6], 0))
  assert.equal(pair.blocked([x, y + 3], 0), false)
  assert.equal(pair.blocked([x + 8.5, y + 3], 0), false)
})

test('five default street tree species share batches, with a separate original twin', () => {
  const stands = standsFor(streetPlants)
  const lit = stands.filter(({ members }) => litTree(members[0]))
  assert.deepEqual(lit.map((s) => s.species).sort(), [
    'banyan',
    'camphor',
    'orange',
    'orchid',
    'palm',
  ])
  assert.ok(referenceTree)
  assert.equal(litTree(referenceTree), false)
  assert.ok(stands.every(({ members }) => members.every((m) => litTree(m) === litTree(members[0]))))
  assert.equal(stands.flatMap((s) => s.members).length, streetPlants.length)
})

test('near and coarse bark retain the right self-shadow tiles as the visible set changes', () => {
  assert.ok(studyTree)
  const trees = [2, 12, 40, 70].map((x) => ({
    ...studyTree!,
    position: [x, 0, 0] as [number, number, number],
  }))
  const levels = [2, 2, 2, 1] as (1 | 2)[]
  const close = closeTrunks(trees, levels, new Vector3(), null)
  assert.deepEqual(close, [true, false, false, false])
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 4)
  setTreeSlots({ geometry: mesh.geometry, matrix: new Matrix4(), material: mesh.material }, 4)
  for (const [range, expected] of [
    ['near', [0]],
    ['far', [1, 2]],
    [undefined, [0, 1, 2]],
  ] as const) {
    fillModel(mesh, range, levels, close, (i) => new Matrix4().makeTranslation(i, 0, 0))
    assert.equal(mesh.count, expected.length)
    assert.deepEqual(
      Array.from(mesh.geometry.getAttribute('treeSlot').array.slice(0, mesh.count)),
      expected,
    )
  }
})
