import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Matrix4, ShaderMaterial, Vector3 } from 'three'
import { VISTA } from '../src/physics/vista.ts'
import { waveMaps } from '../src/rendering/waveMaps.ts'
import { habitatGroves } from '../src/rendering/default/habitatGroves.ts'
import { ocean, oceanUniforms } from '../src/rendering/ink/ocean.glsl.ts'

test('groves stay on the grassy part of both sky projections', () => {
  const sky = new ShaderMaterial({ uniforms: { astride: { value: 0 } } })
  const grove = habitatGroves(sky)
  assert.equal(grove.material.uniforms.astride, sky.uniforms.astride)
  assert.ok(grove.count > 0)
  const matrix = new Matrix4()
  for (let i = 0; i < grove.count; i++) {
    grove.getMatrixAt(i, matrix)
    const { x, y, z } = new Vector3().setFromMatrixPosition(matrix)
    assert.equal(z, 0)
    for (const along of [Math.abs(x) - VISTA.city, Math.abs(x) / 2 - VISTA.slab]) {
      const across = Math.abs(y) - VISTA.slab
      const edge = Math.hypot(Math.max(0, along), Math.max(0, across))
      assert.ok(edge >= 12 && edge < VISTA.meadow - 66)
    }
  }
})

test('the sky reuses canal textures and each wave spans a whole number of periods overhead', () => {
  const widths = [...ocean.matchAll(/swell\(swell(\d+), .*?grain, ([\d.]+),/g)]
  assert.equal(widths.length, waveMaps.length)
  for (const [, index, width] of widths) {
    assert.equal(oceanUniforms['swell' + index].value, waveMaps[Number(index)].map)
    assert.equal(1536 % Number(width), 0)
  }
})
