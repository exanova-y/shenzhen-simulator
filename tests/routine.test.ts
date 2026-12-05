// The executives' Markov chain: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  ACTIVITIES,
  DWELL,
  matrix,
  next,
  occupancy,
  stationary,
} from '../src/street/executiveStateTransition.ts'
import { call, chat, length } from '../src/street/watercooler.ts'

const close = (a: number, b: number, tolerance: number, what: string) =>
  assert.ok(Math.abs(a - b) < tolerance, `${what}: ${a} vs ${b}`)

test('every row of the matrix sums to 1', () => {
  matrix().forEach((row, i) =>
    close(
      row.reduce((s, p) => s + p, 0),
      1,
      1e-12,
      ACTIVITIES[i],
    ),
  )
})

test('next() draws each transition with its probability', () => {
  const p = matrix()
  ACTIVITIES.forEach((from, i) => {
    const n = 10_000
    const counts = ACTIVITIES.map(() => 0)
    // Evenly spaced draws: the counts are exact up to the bin edges.
    for (let k = 0; k < n; k++) counts[ACTIVITIES.indexOf(next(from, (k + 0.5) / n))]++
    counts.forEach((c, j) => close(c / n, p[i][j], 2 / n, `${from} → ${ACTIVITIES[j]}`))
  })
  // u = 1 is past every bin: the fallback returns the last possible activity.
  assert.equal(next('roof', 1), 'glide')
})

test('the stationary distribution is π = πP, and is 7:7:3:14:2 out of 33', () => {
  const pi = stationary()
  const p = matrix()
  pi.forEach((share, j) =>
    close(
      pi.reduce((s, x, i) => s + x * p[i][j], 0),
      share,
      1e-9,
      'fixed point',
    ),
  )
  // Solved by hand: ride = roof, chat = 3/7 roof, glide = 2/7 roof, office = 2 roof.
  ;[7, 7, 3, 14, 2].forEach((k, j) => close(pi[j], k / 33, 1e-9, ACTIVITIES[j]))
})

test('time shares weight visits by their length', () => {
  const timed = { ride: 15, roof: DWELL, chat: DWELL, office: DWELL, glide: 40 }
  const shares = occupancy(timed)
  close(
    shares.reduce((s, x) => s + x),
    1,
    1e-12,
    'sum',
  )
  // Indoors most of the day: 14 × 60 out of 7 × 15 + 24 × 60 + 2 × 40.
  close(shares[ACTIVITIES.indexOf('office')], 840 / 1625, 1e-9, 'office')
})

test('a chat or a call fits in its minute on the roof', () => {
  let seed = 3
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  for (let k = 0; k < 500; k++) {
    assert.ok(length(chat(random)) < DWELL, 'a chat overruns')
    assert.ok(length(call(random)) < DWELL, 'a call overruns')
  }
})
