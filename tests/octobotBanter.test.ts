import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BANTER, Banter } from '../src/street/octobotBanter.ts'
import { VOCALIZATIONS } from '../src/street/octobotVoice.ts'
import { Taxis } from '../src/physics/taxis.ts'
import type { Point } from '../src/street/types.ts'

test('two chatting octobots take turns, a line about every 3 s after the other', () => {
  const banter = new Banter()
  const starts: { bot: number; time: number }[] = []
  let last: string | null = null
  for (let t = 0; t < 300; t += 0.05) {
    const saying = banter.step(t, [[2, 5]])
    const speaker = [2, 5].find((b) => saying.get(b))
    const now = speaker === undefined ? null : `${speaker}:${saying.get(speaker)}`
    if (now && now !== last) starts.push({ bot: speaker!, time: t })
    last = now
    assert.ok(!(saying.get(2) && saying.get(5)), 'never both at once')
  }
  const gaps = starts.slice(1).map((s, k) => s.time - starts[k].time)
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length
  assert.ok(Math.abs(mean - 3) < 0.25, `mean gap ${mean.toFixed(2)} s`)
  assert.ok(gaps.every((g) => g > 2.1 && g < 3.9))
  assert.ok(
    starts.slice(1).every((s, k) => s.bot !== starts[k].bot),
    'they alternate',
  )
})

test('a conversation ends when the pair parts, and only pairs are chatting', () => {
  const banter = new Banter()
  banter.step(0, [[0, 1]])
  assert.equal(banter.step(1, []).size, 0)
})

test('every friendly line has a voice', () => {
  for (const line of BANTER) assert.ok(VOCALIZATIONS[line], `"${line}" has a clip`)
})

test('an octobot followed by another follows it back, and they snuggle up close', () => {
  const taxis = new Taxis(
    [
      [0, 0],
      [5, 0],
    ] as Point[],
    8,
    0.7,
  )
  const world = { people: [], cell: null, passable: () => true, wet: () => false }
  for (let t = 0; t < 20; t += 0.05) taxis.step(t, 0.05, world)
  const [a, b] = taxis.bots
  assert.deepEqual(a.quarry, { kind: 'bot', index: 1 })
  assert.deepEqual(b.quarry, { kind: 'bot', index: 0 })
  const gap = Math.hypot(a.position[0] - b.position[0], a.position[1] - b.position[1])
  assert.ok(gap < 1.7, `${gap.toFixed(2)} m apart`)
  assert.deepEqual(taxis.companions(3.5, null), [[0, 1]])
})
