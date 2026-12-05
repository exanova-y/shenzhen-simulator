// Yudkowsky's hair sits outside his head: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { beard, depth, LOCK, PROUD } from '../src/scene/beard.ts'
import { FACE } from '../src/scene/figure.ts'

test('no vertex of the beard is inside the head', () => {
  const geometry = beard([FACE.x - 0.12, 0, FACE.z - 0.37], [0.2, 0.3, 0.13])
  const position = geometry.getAttribute('position')
  let deepest = Infinity
  for (let i = 0; i < position.count; i++)
    deepest = Math.min(deepest, depth([position.getX(i), position.getY(i), position.getZ(i)]))
  assert.ok(deepest >= PROUD - 1e-6, `deepest vertex at ${deepest}`)
})

test('the beard still reaches forward of the chin and below the jaw', () => {
  const geometry = beard([FACE.x - 0.12, 0, FACE.z - 0.37], [0.2, 0.3, 0.13])
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox!
  assert.ok(max.x > 0.38, `front at ${max.x}`)
  assert.ok(min.z < 0.75, `bottom at ${min.z}`)
})

test('the sidelocks hang clear of the head from top to bottom', () => {
  for (const side of [-1, 1])
    for (let k = 0; k <= 20; k++) {
      const z = LOCK.top - (LOCK.length * k) / 20
      // The side of the lock nearest the head.
      const inner: [number, number, number] = [LOCK.x, side * (LOCK.out - LOCK.radius), z]
      assert.ok(depth(inner) > 1, `lock inside the head at z ${z}`)
    }
})
