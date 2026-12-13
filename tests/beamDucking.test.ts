import assert from 'node:assert/strict'
import { test } from 'node:test'
import { duckForBeam } from '../src/acoustics/beamDucking.ts'
import { RAILGUN } from '../src/physics/railgunImpulse.ts'

function street(currentTime: number, value: number) {
  const events: [string, number, number?][] = []
  const gain = {
    value,
    cancelScheduledValues: (t: number) => events.push(['cancel', t]),
    setValueAtTime: (v: number, t: number) => events.push(['set', t, v]),
    linearRampToValueAtTime: (v: number, t: number) => events.push(['ramp', t, v]),
  }
  const bus = { context: { currentTime }, gain }
  return { bus, events }
}

test('street fades down before impact, stays silent through the beam and fades back', () => {
  const { bus, events } = street(1, 1)
  duckForBeam(bus, 0.25, 0)
  const hit = 1.25 + RAILGUN.charge
  assert.deepEqual(events, [
    ['cancel', 1],
    ['set', 1, 1],
    ['set', hit - 0.3, 1],
    ['ramp', hit, 0],
    ['set', hit + RAILGUN.beam, 0],
    ['ramp', hit + RAILGUN.beam + 0.3, 1],
  ])
})

test('an immediate repeat replaces the recovery ramp without jumping back to full volume', () => {
  const { bus, events } = street(5, 0.6)
  duckForBeam(bus, 0, RAILGUN.charge)
  assert.deepEqual(events, [
    ['cancel', 5],
    ['set', 5, 0.6],
    ['ramp', 5.3, 0],
    ['ramp', 5.6, 1],
  ])
})
