import assert from 'node:assert/strict'
import { test } from 'node:test'
import { duckForBeam } from '../src/acoustics/beamDucking.ts'
import { RAILGUN } from '../src/physics/railgunImpulse.ts'
import { game } from '../src/gameController.ts'
import type { RailgunBlast } from '../src/gameState.ts'
import { audience, GESTURES, saying } from '../src/street/guzeyAudience.ts'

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

test('the controller silences the street for the whole clip and replaces recovery on repeat', () => {
  const cues: RailgunBlast[] = []
  const stop = game.on('railgun', (cue) => cues.push(cue))
  const survey = (time: number) =>
    audience.survey([0, 2, 0], { eye: [0, 0, 1.6], look: [0, 0.97, -0.24] }, time)
  survey(1)
  assert.ok(audience.act('railgun'))
  const lead = saying(GESTURES.railgun.speech)
  const start = 1 + lead
  assert.deepEqual(cues, [{ kind: 'railgun', lead, offset: 0, duration: 10, streetLevel: 0 }])
  const { bus, events } = street(1, 1)
  duckForBeam(bus, cues[0])
  assert.deepEqual(events, [
    ['cancel', 1],
    ['set', start - 0.01, 1],
    ['ramp', start, 0],
    ['set', start + 10, 0],
    ['ramp', start + 10 + 0.3, 1],
  ])
  survey(start + RAILGUN.charge)
  assert.equal(cues.length, 1)
  assert.ok(audience.act('railgun'))
  assert.equal(cues.length, 2)
  assert.equal(cues[1].offset, RAILGUN.charge)
  const repeat = street(5, 0.6)
  duckForBeam(repeat.bus, cues[1])
  assert.deepEqual(repeat.events, [
    ['cancel', 5],
    ['set', 5, 0],
    ['set', 12, 0],
    ['ramp', 12.3, 1],
  ])
  survey(100)
  assert.ok(audience.act('firecrackers'))
  assert.equal(cues.length, 2)
  stop()
})
