// Alexey ejected by a string of firecrackers and back onto his seat: run with `npx tsx --test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  airtime,
  ejection,
  FIRECRACKERS,
  impulse,
  POPS,
  recovery,
} from '../src/physics/firecrackerImpulse.ts'
import { Audience, saying } from '../src/street/guzeyAudience.ts'
import type { Sight, Vector } from '../src/physics/boresight.ts'

test('the string pops in order after the fuse, the big one last', () => {
  assert.equal(POPS.length, FIRECRACKERS.count)
  assert.equal(POPS[0], FIRECRACKERS.fuse)
  for (let i = 1; i < POPS.length; i++) assert.ok(POPS[i] > POPS[i - 1], `pop ${i} after ${i - 1}`)
  assert.equal(ejection(), POPS[POPS.length - 1])
})

test('he sits through the crackle, flies a projectile arc, lands flat, and sits up', () => {
  assert.deepEqual(
    impulse(ejection() - 0.01),
    { lift: 0, spin: 0, over: 0 },
    'seated till the bang',
  )
  const top = impulse(ejection() + airtime() / 2)
  const apex = FIRECRACKERS.launch ** 2 / (2 * FIRECRACKERS.gravity)
  assert.ok(Math.abs(top.lift - apex) < 1e-9, 'apex height')
  assert.ok(top.spin > 0 && top.over === 0, 'flipping, not yet tipping onto his back')
  const landed = impulse(ejection() + airtime() + 0.01)
  assert.equal(landed.lift, 0)
  assert.equal(landed.over, 1, 'flat on his back')
  assert.equal(impulse(recovery()).over, 0, 'sitting up again before he answers')
})

test('"Happy New Year!" throws the string as the greeting ends', () => {
  const alexey = new Audience()
  const seat: Vector = [0, 2, 0]
  const north: Sight = { eye: [0, 0, 1.6], look: [0, 0.97, -0.24] }
  alexey.survey(seat, north, 0)
  assert.equal(alexey.fuse(0), null, 'nothing thrown yet')
  assert.ok(alexey.act('firecrackers', () => 0))
  const thrown = saying(alexey.speech!.text)
  assert.equal(alexey.fuse(thrown + 1), 1)
  assert.ok(alexey.flung(thrown + ejection() + airtime() / 2).lift > 5, 'high in the air')
  assert.ok(alexey.hushed(thrown + 1), 'taken aback until he answers')
  assert.ok(!alexey.offered.includes('firecrackers'), 'not again straight away')
})
