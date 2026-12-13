import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Vector2 } from 'three'
import { basinTiles } from '../src/scene/basinTiles.ts'
import { COURSE, pavingFrame } from '../src/street/pavement.ts'
import type { Street } from '../src/street/types.ts'
import data from '../src/street/street.json' with { type: 'json' }
import { canalNormals, canalPaint } from '../src/rendering/ink/canal.ts'
import { water } from '../src/rendering/photoreal/water.ts'

test('submerged joints follow the mall axis and match the square paving courses', () => {
  const street = data as Street
  const map = basinTiles(street)
  map.updateMatrix()
  const { origin, angle } = pavingFrame(street)!
  const seam = new Vector2(...origin)
  const along = new Vector2(Math.cos(angle), Math.sin(angle))
  for (let i = 0; i < 4; i++) {
    const uv = seam
      .clone()
      .addScaledVector(along, i * COURSE.dark.along)
      .applyMatrix3(map.matrix)
    assert.ok(Math.abs(uv.x - i / 4) < 1e-6 && Math.abs(uv.y) < 1e-6)
  }
  map.dispose()
})

test('both optics reveal the bed while the ink pass keeps the surface normals', () => {
  const physical = water()
  for (const paint of [physical, canalPaint]) {
    assert.ok(paint.transparent && paint.opacity > 0 && paint.opacity < 1)
    assert.ok(paint.depthWrite)
  }
  assert.equal(canalNormals.transparent, false)
  physical.dispose()
})
