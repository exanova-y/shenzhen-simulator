// Boats on the waterways (physics/cruise.ts): run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { junctions, sail, type Channel, type Voyage } from '../src/physics/cruise.ts'

// A main channel 100 m east, periodic; a side channel 20 m north from x = 40.
const main: Channel = {
  line: [
    [0, 0],
    [100, 0],
  ],
  periodic: true,
}
const side: Channel = {
  line: [
    [40, 1],
    [40, 21],
  ],
}
const net = [main, side]
const links = junctions(net)

const boat = (random: () => number, s = 0): Voyage => ({
  channel: 0,
  s,
  dir: 1,
  speed: 2,
  heading: 0,
  joined: null,
  random,
})

test('a side channel opens off the main one where its first point lies', () => {
  assert.equal(links.length, 1)
  assert.equal(links[0].from, 0)
  assert.equal(links[0].to, 1)
  assert.ok(Math.abs(links[0].at - 40) < 1e-9)
})

test('on a periodic main channel a boat runs across the seam and on', () => {
  const v = boat(() => 1, 95) // never turns off
  let at = [0, 0]
  for (let i = 0; i < 50; i++) at = sail(v, net, links, 0.1)
  // 10 m on from 95 is 5 m past the seam.
  assert.ok(Math.abs(at[0] - 5) < 1e-6, `at ${at}`)
})

test('into the side channel, about at its end, and out onto the main channel again', () => {
  const v = boat(() => 0, 35) // always turns off
  const seen: string[] = []
  let farthest = 0
  for (let i = 0; i < 400; i++) {
    const at = sail(v, net, links, 0.1)
    farthest = Math.max(farthest, at[1])
    const now = v.joined ? `side:${v.dir}` : 'main'
    if (seen.at(-1) !== now) seen.push(now)
  }
  assert.ok(farthest > 20, `reached ${farthest} m up the side channel`)
  // It may turn off again later (random() is always 0 here); the first visit is what is checked.
  assert.deepEqual(seen.slice(0, 4), ['main', 'side:1', 'side:-1', 'main'])
})

test('the bow comes round gradually, not at once', () => {
  const v = boat(() => 0, 39.9)
  sail(v, net, links, 0.1)
  // Now in the side channel, whose course is north (π/2); one step turns only so far.
  assert.equal(v.channel, 1)
  assert.ok(v.heading > 0 && v.heading < 0.1, `heading ${v.heading}`)
})
