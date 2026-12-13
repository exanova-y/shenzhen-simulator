import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MeshBasicMaterial,
  MeshNormalMaterial,
  ShaderLib,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from 'three'
import { NO_GLOW, withoutGlow } from '../src/rendering/ink/foliageGlow.ts'
import { fragment } from '../src/rendering/ink/ink.glsl.ts'

test('glow exclusion survives normal-buffer quantization, while leaving shared materials intact', () => {
  const tag = Number(NO_GLOW)
  const stored = Math.round(tag * 255) / 255
  assert.ok(stored > 0 && stored < 0.1 && Math.abs(stored - tag) < 0.005)
  for (const [source, chunks] of [
    [new MeshBasicMaterial(), ShaderLib.basic],
    [new MeshNormalMaterial(), ShaderLib.normal],
  ] as const) {
    const material = withoutGlow(source.clone())
    const shader = { ...chunks, uniforms: {} } as WebGLProgramParametersWithUniforms
    material.onBeforeCompile(shader, {} as WebGLRenderer)
    const output = shader.fragmentShader
    assert.ok(output.trim().endsWith(`gl_FragColor.a = ${NO_GLOW};\n}`))
    assert.ok(!source.customProgramCacheKey().includes('no-glow'))
  }
  assert.match(fragment, /if \(!skipsGlow\(surface.a\)\)/)
  assert.match(fragment, /if \(skipsGlow\(texelFetch.*continue;/)
})
