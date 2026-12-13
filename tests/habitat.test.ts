import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { Box3, Mesh, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { HABITATS } from '../src/physics/bend.ts'
import { VISTA } from '../src/physics/vista.ts'

test('the shipped habitat decodes in Three.js with matching cylinder and camera frames', async () => {
  const data = await readFile(new URL('../public/models/habitat.glb', import.meta.url))
  assert.ok(data.byteLength <= 25 * 1024 ** 2)
  const { scene } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '')
  for (const key of ['axis', 'canal']) {
    const { eye, target, lens } = scene.userData[key]
    assert.ok(eye.every(Number.isFinite) && target.every(Number.isFinite))
    assert.ok(lens > 0 && lens < 100)
    // North points toward -Z in Three, with the axis view above the towers.
    assert.ok(target[2] < eye[2])
  }
  assert.ok(scene.userData.axis.eye[1] > HABITATS.oneill.across)
  assert.ok(scene.userData.canal.eye[1] < 20)
  const window = scene.getObjectByName('Window')
  assert.ok(window instanceof Mesh)
  const size = new Box3().setFromObject(window, true).getSize(new Vector3())
  assert.ok(Math.abs(size.y - 2 * HABITATS.oneill.across) < 0.1)
  assert.ok(Math.abs(size.z - 2 * VISTA.endcap) < 10)
  for (const name of ['Canal_water', 'marble', 'City', 'Habitat_coast', 'Habitat_groves']) {
    const mesh = scene.getObjectByName(name)
    assert.ok(mesh instanceof Mesh && mesh.geometry.getAttribute('color'), name)
  }
})
