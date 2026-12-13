import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ShaderLib, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three'
import { canalNormals, canalPaint, waveClock } from '../src/rendering/ink/canal.ts'
import { waveMaps } from '../src/rendering/waveMaps.ts'
import { curve, setBend } from '../src/scene/curvature.ts'

function patch(pass: 'normal' | 'phong') {
  const material = pass === 'normal' ? canalNormals : canalPaint
  const shader = { ...ShaderLib[pass], uniforms: {} } as WebGLProgramParametersWithUniforms
  material.onBeforeCompile(shader, {} as WebGLRenderer)
  assert.equal(shader.uniforms.waveTime, waveClock)
  waveMaps.forEach(({ map }, i) => assert.equal(shader.uniforms[`wave${i}`].value, map))
  assert.equal(shader.vertexShader.match(/textureLod\(/g)?.length, 2)
  assert.equal(shader.fragmentShader.match(/textureGrad\(/g)?.length, 4)
  if (pass === 'normal') assert.match(shader.fragmentShader, /gl_FragColor.a = 0.5;/)
  return shader
}

test('ink colour and reflection normals share waves, including across the curved street seam', () => {
  for (const pass of ['phong', 'normal'] as const) {
    const flat = patch(pass)
    assert.doesNotMatch(flat.vertexShader, /#define STREET_CELL/)
    assert.match(flat.vertexShader, /waveContinuity = 1.0;/)
  }
  curve(canalPaint)
  curve(canalNormals)
  setBend({ origin: [0, 0], angle: 0, start: 36, period: [500, 360] }, 560)
  for (const pass of ['phong', 'normal'] as const) {
    const { vertexShader, fragmentShader, uniforms } = patch(pass)
    assert.match(vertexShader, /#define STREET_CELL/)
    assert.match(vertexShader, /smoothstep\(0.6, 1.4, streetEndDistance\(canalPosition\)\)/)
    assert.match(vertexShader, /lift \*= waveContinuity;[\s\S]*bend\(modelMatrix/)
    assert.match(fragmentShader, /slope.y\) \* waveContinuity/)
    assert.equal(uniforms.bendOn.value, 1)
    const walls = uniforms.bendWalls.value
    assert.equal(walls[2].x * 36 + walls[2].z, 0)
    assert.equal(walls[3].x * 396 + walls[3].z, 0)
    assert.ok(walls[2].x > 0 && walls[3].x < 0)
  }
  setBend(null, 0)
  assert.equal(patch('phong').uniforms.bendOn.value, 0)
})
