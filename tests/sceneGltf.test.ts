import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  Color,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
} from 'three'
import { flatten } from '../src/scene/sceneGltf.ts'

test('Blender receives each instance tint multiplied by its vertex exposure', () => {
  const geometry = new PlaneGeometry()
  const shade = new Float32BufferAttribute(new Float32Array(12).fill(0.5), 3)
  geometry.setAttribute('color', shade)
  const material = new MeshStandardMaterial({ vertexColors: true })
  const plants = new InstancedMesh(geometry, material, 2)
  plants.setColorAt(0, new Color(1, 0.5, 0))
  plants.setColorAt(1, new Color(0, 1, 0.5))
  const empty = new InstancedMesh(geometry, material, 0)
  const root = new Group().add(plants, empty)
  const flat = flatten(root)
  assert.equal(flat.children.length, 1)
  const colors = (flat.children[0] as Mesh).geometry.getAttribute('color')
  assert.equal(colors.count, 8)
  assert.deepEqual([...colors.array.slice(0, 3)], [128, 64, 0])
  assert.deepEqual([...colors.array.slice(12, 15)], [0, 128, 64])
})
