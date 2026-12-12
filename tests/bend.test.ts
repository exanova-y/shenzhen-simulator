// The curved torus's shape: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bend, CURVATURE, inhabit } from '../src/physics/bend.ts'

test('the viewer and what stands over them are not moved', () => {
  assert.deepEqual(bend([0, 0, 0]), [0, 0, 0])
  assert.deepEqual(bend([0, 0, 30]), [0, 0, 30])
})

test('ground climbs by about d² / 2R, more steeply along the mall than across', () => {
  const [, , along] = bend([40, 0, 0])
  const [, , across] = bend([0, 40, 0])
  assert.ok(Math.abs(along - 40 ** 2 / (2 * CURVATURE.along)) < 0.05, `${along}`)
  assert.ok(Math.abs(across - 40 ** 2 / (2 * CURVATURE.across)) < 0.05, `${across}`)
  assert.ok(along > across)
})

test('towers lean in towards the axis and never pass through it', () => {
  const foot = bend([200, 0, 0])
  const top = bend([200, 0, 292])
  assert.ok(top[0] < foot[0] && top[0] > 0, 'the top is nearer the viewer than the foot')
  assert.ok(bend([200, 0, 1000])[0] > 0, 'even something taller than the radius')
})

test('distance over the ground is kept: an arc is as long as the street it bends', () => {
  let length = 0
  let last = bend([0, 0, 0])
  for (let along = 1; along <= 200; along++) {
    const next = bend([along, 0, 0])
    length += Math.hypot(next[0] - last[0], next[2] - last[2])
    last = next
  }
  assert.ok(Math.abs(length - 200) < 0.01, `${length}`)
})

test('neighbouring points stay neighbours, so the surface does not tear', () => {
  for (const [along, across] of [
    [180, 0],
    [-359, 250],
    [0, -749],
  ]) {
    const a = bend([along, across, 0])
    const b = bend([along + 0.01, across + 0.01, 0])
    assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.03)
  }
})

test('bending never stretches: a ball round a thing still holds it once bent', () => {
  // cull.ts relies on this to test a mesh by the ball round it.
  const apart = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
  let worst = 0
  for (let along = -700; along <= 700; along += 35)
    for (let across = -700; across <= 700; across += 35)
      for (const height of [-1, 0, 20, 150, 300])
        for (const [da, dc, dh] of [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
          [3, -4, 2],
          [20, 20, 20],
        ]) {
          const flat = Math.hypot(da, dc, dh)
          const bent = apart(
            bend([along, across, height]),
            bend([along + da, across + dc, height + dh]),
          )
          worst = Math.max(worst, bent / flat)
        }
  assert.ok(worst < 1.01, `stretched by ${worst}`)
})

test("the O'Neill cylinder: the mall stays straight, the ground climbs across it", () => {
  inhabit('oneill')
  try {
    const [along, , up] = bend([150, 0, 0])
    assert.equal(along, 150)
    assert.equal(up, 0)
    assert.deepEqual(bend([0, 0, 30]), [0, 0, 30])
    const [, across, rise] = bend([0, 40, 0])
    assert.ok(Math.abs(rise - 40 ** 2 / (2 * CURVATURE.across)) < 0.2, `${rise}`)
    assert.ok(across < 40)
    // A quarter turn across stands the street on its side, a wall the height of the radius.
    const [, side, wall] = bend([0, (Math.PI / 2) * CURVATURE.across, 0])
    assert.ok(Math.abs(side - CURVATURE.across) < 1e-6 && Math.abs(wall - CURVATURE.across) < 1e-6)
  } finally {
    inhabit('torus')
  }
})
