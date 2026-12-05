// The distant crowd's chatter level: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BED, hubbub } from '../src/acoustics/hubbub.ts'

test('full on the street, fading with height, gone high above it', () => {
  assert.equal(hubbub(1.7, false), BED)
  const roof = hubbub(25, false)
  assert.ok(roof > 0 && roof < BED / 2, `roof ${roof}`)
  assert.equal(hubbub(80, false), 0)
})

test('muffled, not silenced, inside a shack', () => {
  const inside = hubbub(1.7, true)
  assert.ok(inside > 0 && inside < BED / 2)
})
