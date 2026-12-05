// The pixel-ratio governor on made-up frame times: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BUDGET, regulate, throttle } from '../src/rendering/pixelRatioGovernor.ts'

test('starts at 2× on an ordinary screen and at most 3× on a dense one', () => {
  assert.equal(throttle(1).dpr, 2)
  assert.equal(throttle(2).dpr, 2)
  assert.equal(throttle(4).dpr, 3)
})

test('a slow second sheds pixels in proportion, never below 1×', () => {
  const t = throttle(2)
  // 33 ms is half the budget's speed: about 1/√2 the ratio halves the pixels.
  assert.equal(regulate(t, 33), 1.375)
  for (let i = 0; i < 10; i++) regulate(t, 80)
  assert.equal(t.dpr, 1)
})

test('frames at vsync try more pixels after a few seconds', () => {
  const t = throttle(2)
  regulate(t, 30)
  const low = t.dpr
  for (let i = 0; i < 3; i++) assert.equal(regulate(t, BUDGET), low)
  assert.equal(regulate(t, BUDGET), low + 0.25)
})

test('a ratio that proved too slow is not retried for a minute', () => {
  const t = throttle(2)
  regulate(t, 20) // 2× is too slow → 1.75×
  assert.equal(t.dpr, 1.75)
  for (let s = 0; s < 50; s++) regulate(t, BUDGET)
  assert.equal(t.dpr, 1.75, 'holds below the failed 2×')
  for (let s = 0; s < 20; s++) regulate(t, BUDGET)
  assert.equal(t.dpr, 2, 'tries again after the memory fades')
})
