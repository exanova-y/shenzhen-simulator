// Distant traffic horns, the schedule and voicing without Web Audio: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  FARTHEST,
  MAX_GAP,
  MEAN_GAP,
  MIN_GAP,
  NEAREST,
  answer,
  gap,
  honk,
  pattern,
  propagate,
  span,
  type Vehicle,
} from '../src/acoustics/farfield.ts'

/** A small seeded generator (mulberry32), so every run draws the same street. */
function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const SCOOTER_HORN = 0.4 // horn.ts PEAK: the nearby scooter's horn at arm's length
const DRAWS = 4000

test('gaps stay within bounds and average near the mean', () => {
  const random = seeded(1)
  const gaps = Array.from({ length: DRAWS }, () => gap(random))
  for (const g of gaps) assert.ok(g >= MIN_GAP && g <= MAX_GAP)
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length
  assert.ok(Math.abs(mean - MEAN_GAP) < 1.5, `mean gap ${mean}`)
  // Irregular, not a metronome: a wide spread of intervals.
  assert.ok(Math.max(...gaps) - Math.min(...gaps) > 15)
})

test('cars are most of the honks; trucks next; mopeds rare but present', () => {
  const random = seeded(2)
  const count: Record<Vehicle, number> = { car: 0, truck: 0, moped: 0 }
  for (let i = 0; i < DRAWS; i++) count[honk(random).vehicle]++
  assert.ok(count.car / DRAWS > 0.6, `cars ${count.car}`)
  assert.ok(count.truck > count.moped && count.moped > 0)
})

test('patterns are one to five presses, ordered, never overlapping, or one lean', () => {
  const random = seeded(3)
  const sizes = new Set<number>()
  for (const vehicle of ['car', 'truck', 'moped'] as Vehicle[]) {
    for (let i = 0; i < 500; i++) {
      const taps = pattern(vehicle, random)
      sizes.add(taps.length)
      assert.ok(taps.length >= 1 && taps.length <= 5)
      assert.equal(taps[0].at, 0)
      for (let j = 1; j < taps.length; j++)
        assert.ok(taps[j].at > taps[j - 1].at + taps[j - 1].hold, 'a gap between presses')
      for (const { hold } of taps) assert.ok(hold > 0.05 && hold <= 2.6)
      assert.ok(span(taps) < 4)
    }
  }
  for (const n of [1, 2, 3, 4, 5]) assert.ok(sizes.has(n), `a pattern of ${n}`)
})

test('distant horns sit well under the nearby scooter horn, and still have body', () => {
  const random = seeded(4)
  for (let i = 0; i < DRAWS; i++) {
    const event = honk(random)
    assert.ok(event.gain < SCOOTER_HORN * 0.7, `gain ${event.gain}`)
    assert.ok(event.gain > 0.02, 'audible')
    assert.ok(event.cutoff >= 2500, 'the 300–800 Hz body is kept')
    assert.ok(event.distance >= NEAREST && event.distance <= FARTHEST)
    assert.ok(Math.abs(event.pan) <= 0.8)
  }
})

test('farther is quieter and duller', () => {
  const near = propagate(NEAREST)
  const far = propagate(FARTHEST)
  assert.ok(far.gain < near.gain && far.cutoff < near.cutoff)
  assert.deepEqual(propagate(5), near)
})

test('about three in ten events get an answer, a moment later', () => {
  const random = seeded(5)
  const replies = Array.from({ length: DRAWS }, () => answer(random))
  const answered = replies.filter((r) => r !== null)
  assert.ok(Math.abs(answered.length / DRAWS - 0.3) < 0.05)
  for (const r of answered) assert.ok(r >= 0.8 && r <= 2.6)
})
