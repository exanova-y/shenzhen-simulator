// The crosshair on a figure: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { boresight, intercept } from '../src/physics/boresight.ts'
import type { Body, Pane, Sight } from '../src/physics/boresight.ts'

const body: Body = { feet: [0, 3, 0], height: 1.7, radius: 0.35 }
const level = (look: [number, number, number]): Sight => {
  const n = Math.hypot(...look)
  return { eye: [0, 0, 1.6], look: [look[0] / n, look[1] / n, look[2] / n] }
}

test('looking straight at someone gives the range to their axis', () => {
  assert.ok(Math.abs(boresight(level([0, 1, 0]), body) - 3) < 1e-9)
})

test('a glance past their shoulder, over their head or behind misses', () => {
  assert.equal(boresight(level([0.2, 1, 0]), body), Infinity, 'to the side')
  assert.equal(boresight(level([0, 1, 0.2]), body), Infinity, 'over the head')
  assert.equal(boresight(level([0, -1, 0]), body), Infinity, 'behind')
  assert.equal(boresight(level([0, 0, -1]), body), Infinity, 'at the feet')
})

test('looking down at their knees still counts', () => {
  assert.ok(Number.isFinite(boresight(level([0, 3, -1.2]), body)))
})

// A shop window 8 m wide and 5 m tall, 3 m north, running east.
const window8: Pane = { base: [0, 3, 0], along: [1, 0], width: 8, height: 5 }

test('the crosshair on a shop window gives the range to it', () => {
  assert.ok(Math.abs(intercept(level([0, 1, 0]), window8) - 3) < 1e-9)
  // 45° to the right still lands on it, 3 m east of its middle: 3√2 m away.
  assert.ok(Math.abs(intercept(level([1, 1, 0]), window8) - 3 * Math.SQRT2) < 1e-9)
})

test('looking away from, past or along a window misses it', () => {
  assert.equal(intercept(level([0, -1, 0]), window8), Infinity, 'facing away')
  assert.equal(intercept(level([2, 1, 0]), window8), Infinity, 'past its end')
  assert.equal(intercept(level([1, 0, 0]), window8), Infinity, 'along the wall')
  assert.equal(intercept(level([0, 1, 2]), window8), Infinity, 'over its top')
  assert.equal(intercept(level([0, 1, -1]), window8), Infinity, 'at the paving short of it')
})
