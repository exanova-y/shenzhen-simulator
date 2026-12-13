import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Color, Vector3 } from 'three'
import { SPRING } from '../src/chroma/palette.ts'
import { habitatTree } from '../src/rendering/default/habitatTree.ts'

test('habitat grove instances share a closed unit profile with smooth outward normals', () => {
  const tree = habitatTree()
  tree.computeBoundingBox()
  assert.equal(tree.boundingBox!.min.z, 0)
  assert.equal(tree.boundingBox!.max.z, 1)
  const { position, normal } = tree.attributes
  assert.equal(position.count, 32)
  for (let i = 0; i < position.count; i++) {
    const n = new Vector3().fromBufferAttribute(normal, i)
    assert.ok(Math.abs(n.length() - 1) < 1e-6)
    assert.ok(position.getX(i) * n.x + position.getY(i) * n.y > 0)
  }

  const index = tree.getIndex()!.array
  const edges = new Set<string>()
  for (let i = 0; i < index.length; i++) {
    const a = index[i]
    const b = index[i % 3 === 2 ? i - 2 : i + 1]
    if (!edges.delete(`${b},${a}`)) edges.add(`${a},${b}`)
  }
  assert.equal(edges.size, 0)
})

test('habitat tree variants repeat their silhouette and baked palette gradient', () => {
  const { position, color } = habitatTree(2).attributes
  const copy = habitatTree(2).attributes
  const other = habitatTree(3).attributes
  assert.deepEqual(position.array, copy.position.array)
  assert.deepEqual(color.array, copy.color.array)
  assert.notDeepEqual(position.array, other.position.array)
  assert.notDeepEqual(color.array, other.color.array)
  assert.equal(color.getX(4), Math.fround(new Color(SPRING.barkBrown).r))
  for (const i of [8, 14, 20]) assert.ok(color.getY(i) < color.getY(i + 6))
})
