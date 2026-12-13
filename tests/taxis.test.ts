import { test } from 'node:test'
import assert from 'node:assert/strict'
import { LATCH, RADIUS, Taxis, type Surroundings } from '../src/physics/taxis.ts'
import type { Point } from '../src/street/types.ts'

const open = (people: Point[], wet: (p: Point) => boolean = () => false): Surroundings => ({
  people,
  cell: null,
  passable: () => true,
  wet,
})

test('an octobot latches onto a person in reach and closes to a standoff behind them', () => {
  const taxis = new Taxis([[0, 0]])
  const world = open([[6, 0]])
  for (let t = 0; t < 20; t += 0.05) taxis.step(t, 0.05, world)
  const [bot] = taxis.bots
  assert.deepEqual(bot.quarry, { kind: 'person', index: 0 })
  const gap = Math.hypot(6 - bot.position[0], -bot.position[1])
  assert.ok(gap > 1.6 && gap < 2.6, `kept ${gap.toFixed(2)} m back`)
})

test('it follows for 30 s to 2 min, then chooses again', () => {
  const taxis = new Taxis([[0, 0]])
  taxis.step(0, 0.05, open([[3, 0]]))
  const { until } = taxis.bots[0]
  assert.ok(until >= LATCH[0] && until <= LATCH[1])
  taxis.step(until + 1, 0.05, open([[3, 0]]))
  assert.ok(taxis.bots[0].until > until + 1, 'a fresh latch began')
})

test('no one in reach: it wanders; another octobot in reach can be its quarry', () => {
  const alone = new Taxis([[0, 0]])
  alone.step(0, 0.05, open([[RADIUS + 5, 0]]))
  assert.equal(alone.bots[0].quarry, null)
  const pair = new Taxis([
    [0, 0],
    [4, 0],
  ])
  pair.step(0, 0.05, open([]))
  assert.deepEqual(pair.bots[0].quarry, { kind: 'bot', index: 1 })
})

test('it swims where the surroundings are wet, and goes round a wall', () => {
  const taxis = new Taxis([[0, 0]])
  // A wall across x = 1 for |y| < 0.5, and water beyond x = 2.
  const world: Surroundings = {
    ...open([[5, 0]], ([x]) => x > 2),
    passable: ([x, y]) => !(Math.abs(x - 1) < 0.2 && Math.abs(y) < 0.5),
  }
  for (let t = 0; t < 15; t += 0.05) taxis.step(t, 0.05, world)
  const [bot] = taxis.bots
  assert.ok(bot.position[0] > 2, 'got past the wall')
  assert.equal(bot.medium, 'water')
})
