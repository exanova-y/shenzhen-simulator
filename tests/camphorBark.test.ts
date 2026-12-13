import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  BufferGeometry,
  Float32BufferAttribute,
  Matrix4,
  MeshStandardMaterial,
  Texture,
  ShaderLib,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from 'three'
import { camphorBark } from '../src/rendering/default/camphorBark.ts'
import { barkMesh } from '../src/rendering/default/barkMesh.ts'
import { TUNING } from '../src/rendering/tuning.ts'

function panel() {
  const geometry = new BufferGeometry()
  // Two triangles share a diagonal but no indices, as at a UV island edge.
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 0, 0], 3),
  )
  geometry.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2))
  const matrix = new Matrix4().makeScale(0.1, 0.1, 0.1)
  return { geometry, matrix, material: new MeshStandardMaterial() }
}

test('trunk subdivision joins UV seams, preserves winding and leaves upper boughs alone', () => {
  const source = panel()
  const mesh = barkMesh(source, 5)
  const { position, normal } = mesh.attributes
  const unique = new Set<string>()
  for (let i = 0; i < position.count; i++) {
    assert.equal(normal.getY(i), -1)
    unique.add(position.getX(i) + ',' + position.getZ(i))
  }
  assert.equal(unique.size, position.count)
  assert.ok(position.count > 6 && position.count <= 22000)
  const coarse = barkMesh(source, 5, false)
  assert.equal(coarse.index!.count, 6)
  assert.equal(coarse.attributes.position.count, 4)
  assert.deepEqual(coarse.attributes.position.array, position.array.slice(0, 12))
  assert.equal(source.geometry.attributes.position.count, 6)
  source.matrix.setPosition(0, 0, 0.5)
  assert.equal(barkMesh(source, 5).index!.count, 6)
})

test('camphor colour, ink and shadow share height sampling before projection', () => {
  const maps = { color: new Texture(), normal: new Texture(), height: new Texture() }
  const part = camphorBark(panel(), 5, maps)
  assert.ok(part.matrix.equals(new Matrix4()))
  for (const [material, chunks] of [
    [part.material, ShaderLib.standard],
    [part.ink!, ShaderLib.normal],
    [part.depth, ShaderLib.depth],
  ] as const) {
    const shader = { ...chunks, uniforms: {} } as WebGLProgramParametersWithUniforms
    material.onBeforeCompile(shader, {} as WebGLRenderer)
    assert.match(shader.vertexShader, /length\(instanceMatrix\[2\].xyz\)/)
    assert.match(shader.vertexShader, /modelMatrix \* instanceMatrix\[3\]\).xyz, cameraPosition/)
    assert.equal(shader.uniforms.barkHeight.value, maps.height)
    assert.equal(shader.vertexShader.match(/textureLod\(barkHeight/g)?.length, 3)
    const move = shader.vertexShader.indexOf('transformed += normal')
    assert.ok(move >= 0 && move < shader.vertexShader.indexOf('#include <project_vertex>'))
    if (material !== part.depth) assert.match(shader.fragmentShader, /getTangentFrame/)
  }
})

test('a species shares its bark tile size and displacement scale across all passes', () => {
  const maps = { color: new Texture(), normal: new Texture(), height: new Texture() }
  for (const bark of ['barkPale', 'barkPalm', 'barkSmooth'] as const) {
    const part = camphorBark(panel(), 10, maps, bark)
    for (const material of [part.material, part.ink!, part.depth]) {
      const shader = { ...ShaderLib.standard, uniforms: {} } as WebGLProgramParametersWithUniforms
      material.onBeforeCompile(shader, {} as WebGLRenderer)
      assert.equal(shader.uniforms.treeHeight.value, 10)
      assert.equal(shader.uniforms.barkSpan.value, TUNING.bark.span[bark])
      assert.equal(shader.uniforms.barkRelief.value, 0.012 * TUNING.bark.depth[bark])
      if (material !== part.depth) assert.match(shader.fragmentShader, /if \(barkDetail > 0.0\)/)
    }
  }
})
