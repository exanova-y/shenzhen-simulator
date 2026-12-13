import { test } from 'node:test'
import assert from 'node:assert/strict'
import { crawl, type Mover } from '../src/physics/locomotion.ts'
import { hulled, pose } from '../src/physics/deck.ts'
import type { Point } from '../src/street/types.ts'

const mover = (heading = 0): Mover => ({ position: [0, 0], heading, speed: 1.5, stride: 0 })
// A wall across the way east, 3 m off.
const walled = { cell: null, passable: ([x]: Point) => x < 3 }

test('it feels a wall ahead and turns off well before reaching it, then goes along it', () => {
  const bot = mover()
  let turnedAt: number | null = null
  for (let k = 0; k < 120; k++) {
    crawl(bot, 0.05, walled, 10, 5)
    if (turnedAt === null && Math.abs(bot.position[1]) > 1e-6) turnedAt = bot.position[0]
    assert.ok(bot.position[0] < 3, 'never into the wall')
  }
  assert.ok(turnedAt !== null && turnedAt < 1, `began turning ${(3 - turnedAt!).toFixed(1)} m off`)
  assert.ok(Math.abs(bot.position[1]) > 2, 'and went on along it')
})

test('it does not shy from a wall beyond what it is heading for', () => {
  const bot = mover()
  // Heading for something 1 m ahead, with the wall 3 m off: the way there is clear.
  crawl(bot, 0.05, walled, 1, 5)
  assert.equal(bot.heading, 0)
})

test('boxed in on every side, it does not move', () => {
  const bot = mover()
  assert.equal(
    crawl(bot, 0.05, { cell: null, passable: ([x, y]) => Math.hypot(x, y) < 0.01 }, 10, 5),
    false,
  )
  assert.deepEqual(bot.position, [0, 0])
})

test('a boat hull is solid where the boat is now, and open water once it drifts on', () => {
  const boat = { center: [0, 0] as Point, angle: 0, drift: 10 }
  const here = pose(boat, 0, 0)
  assert.ok(hulled(boat, here, here.at))
  assert.ok(!hulled(boat, here, [here.at[0], here.at[1] + 1.5]), 'beside the beam is water')
  const later = pose(boat, 0, 13)
  assert.ok(!hulled(boat, later, here.at), 'it has drifted off that spot')
})
