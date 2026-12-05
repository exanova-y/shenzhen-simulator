// Walkers on their phones: they give way to nobody, and walking into someone startles them.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Relief } from '../src/physics/collision.ts'
import { relief } from '../src/physics/relief.ts'
import { Throng, VIEWER } from '../src/physics/throng.ts'
import { crowd } from '../src/street/crowd.ts'
import { apology, reaction } from '../src/street/scrollPhone.ts'
import type { Point, Street } from '../src/street/types.ts'

const street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
) as Street
const world = new Relief(relief(street))
const STILL: Point = [0, 0]
const DT = 1 / 60

function throng() {
  const t = new Throng(crowd(street, world), world)
  t.step(0, DT, null)
  return t
}

/** Steps with the viewer walking at the agent head-on from `gap` metres ahead. */
function approach(t: Throng, i: number, from: number, gap = 5) {
  const a = t.agents[i]
  const [hx, hy] = a.pose.heading
  for (let s = from; s < from + 0.2; s += DT) {
    const [x, y] = a.position
    t.step(s, DT, { position: [x + hx * gap, y + hy * gap], velocity: [-hx * 1.4, -hy * 1.4] })
  }
}

test('half the crowd reads, and readers give way to nobody; the attentive step aside', () => {
  const t = throng()
  const readers = t.agents.filter((a) => a.reader).length
  assert.ok(readers > 0 && readers < t.agents.length, `${readers} readers`)
  const reader = t.agents.findIndex((a) => a.reader)
  const attentive = t.agents.findIndex((a) => !a.reader && !a.walker.look.phone)
  approach(t, reader, 1)
  assert.equal(t.agents[reader].yielding, null, 'eyes on the screen')
  approach(t, attentive, 1)
  assert.equal(t.agents[attentive].yielding, VIEWER, 'sidesteps the viewer')
})

test('walking into someone: a swerve and a 2 s look round, then back to the line', () => {
  const t = throng()
  const i = t.agents.findIndex((a) => a.reader)
  const a = t.agents[i]
  for (let s = DT; s < 1; s += DT) t.step(s, DT, null)
  // Lean on them for a moment: one bump, from its first frame.
  for (let s = 1; s < 1.3; s += DT) {
    const [px, py] = a.position
    t.step(s, DT, { position: [px + 0.6, py], velocity: STILL })
  }
  const [x, y] = a.position
  assert.ok(Math.abs(a.startledUntil - 3) < 2 * DT, `looks round until ${a.startledUntil}`)
  assert.ok(Math.abs(a.target) > 1, `veers ${a.target} m off the route`)
  // The viewer walks off; once the look round is over the reader drifts back to the route.
  const away: Point = [x + 50, y + 50]
  for (let s = 1 + DT; s < 6; s += DT) t.step(s, DT, { position: away, velocity: STILL })
  assert.equal(a.target, 0)
  assert.ok(Math.abs(a.offset) < 0.1, `offset ${a.offset}`)
})

test('readers react to the feed now and then, and apologise after a bump', () => {
  const said = new Set<string>()
  let silent = 0
  for (let s = 0; s < 300; s += 0.1) {
    const line = reaction(4, s)
    if (line) said.add(line)
    else silent++
  }
  assert.ok(said.size >= 4, [...said].join(' '))
  assert.ok(silent > 2000, 'mostly quiet')
  assert.ok(apology(4, 12.3).length > 0)
})
