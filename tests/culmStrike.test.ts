// The bamboo walkway's footstep plan: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { culmStrike } from '../src/acoustics/culmStrike.ts'

test('a bamboo step rings two or three hollow modes between 450 and 1500 Hz', () => {
  for (let i = 0; i < 200; i++) {
    const { modes } = culmStrike()
    assert.ok(modes.length === 2 || modes.length === 3)
    for (const { frequency, decay } of modes) {
      assert.ok(frequency > 450 && frequency < 1500, `mode at ${frequency} Hz`)
      assert.ok(decay > 0 && decay < 0.2)
    }
  }
})

test('no two steps alike, and a loose neighbour sometimes rattles, fainter and later', () => {
  const strikes = Array.from({ length: 200 }, () => culmStrike())
  const fundamentals = new Set(strikes.map((s) => s.modes[0].frequency.toFixed(1)))
  assert.ok(fundamentals.size > 150)
  const rattles = strikes.flatMap((s) => (s.rattle ? [{ ...s.rattle, own: s.modes }] : []))
  assert.ok(rattles.length > 20 && rattles.length < 140, `${rattles.length} rattles`)
  for (const { delay, modes, own } of rattles) {
    assert.ok(delay > 0 && delay < 0.1)
    assert.ok(modes[0].peak < own[0].peak)
  }
})
