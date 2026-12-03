// Bumping into a pedestrian: run with `pnpm test`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Relief } from '../src/physics/collision.ts'
import { relief } from '../src/physics/relief.ts'
import { Throng } from '../src/physics/throng.ts'
import { crowd } from '../src/street/crowd.ts'
import type { Point, Street } from '../src/street/types.ts'

const street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
) as Street
const world = new Relief(relief(street))
const STILL: Point = [0, 0]
const DT = 1 / 60

test('a bumped pedestrian heeds the viewer for 2 s from the moment of contact', () => {
  const throng = new Throng(crowd(street, world), world)
  throng.step(0, DT, null)
  const agent = throng.agents[0]
  assert.equal(agent.heedUntil, -Infinity, 'nobody heeds a viewer who has not touched them')

  // Stand right against them for half a second: one bump, not one per frame.
  const leanOn = (from: number) => {
    for (let t = from; t < from + 0.5; t += DT) {
      const [x, y] = agent.position
      throng.step(t, DT, { position: [x + 0.6, y], velocity: STILL })
    }
  }
  leanOn(1)
  assert.ok(Math.abs(agent.heedUntil - 3) < 2 * DT, `heeds until ${agent.heedUntil}`)

  // Step well away, then bump again: a fresh 2 s.
  throng.step(2, DT, { position: [agent.position[0] + 20, agent.position[1]], velocity: STILL })
  leanOn(4)
  assert.ok(Math.abs(agent.heedUntil - 6) < 2 * DT, `heeds until ${agent.heedUntil}`)
})
