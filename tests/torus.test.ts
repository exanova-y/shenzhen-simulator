// Periodic boundary conditions of the torus street: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { apart, confine, images, wrap } from '../src/physics/torus.ts'
import type { Period } from '../src/physics/torus.ts'

const SLAB: Period = [500, 500]

test('wrapping keeps a place on the slab and is the identity inside it', () => {
  assert.equal(wrap(10, 500), 10)
  assert.equal(wrap(-249, 500), -249)
  assert.equal(wrap(251, 500), -249)
  assert.equal(wrap(-251, 500), 249)
  assert.equal(wrap(1260, 500), 260 - 500)
})

test('walking off an edge enters at the opposite edge only on a torus', () => {
  assert.equal(confine(252, 500, true), -248)
  assert.equal(confine(252, 500, false), 250)
  assert.equal(confine(-30, 500, false), -30)
})

test('distance is to the nearest image across the seam', () => {
  // 490 m apart on the slab, 10 m apart across the seam.
  assert.equal(apart(490, 0, 0, SLAB), 10)
  assert.equal(apart(490, 0, 0, null), 490)
  assert.equal(apart(0, 3, -495, SLAB), Math.hypot(3, 5))
})

test('the eight neighbouring copies surround the slab, the slab first', () => {
  const offsets = images(SLAB)
  assert.deepEqual(offsets[0], [0, 0])
  assert.equal(new Set(offsets.map(String)).size, 9)
  assert.ok(offsets.every(([e, n]) => Math.abs(e) <= 500 && Math.abs(n) <= 500))
})
