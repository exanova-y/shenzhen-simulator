import assert from 'node:assert/strict'
import { test } from 'node:test'
import { RAILGUN, recovery } from '../src/physics/railgunImpulse.ts'
import { Audience, GESTURES, saying } from '../src/street/guzeyAudience.ts'
import { starGrowth } from '../src/scene/starPath.ts'

const start = 12
function atBench() {
  const alexey = new Audience()
  alexey.survey([0, 2, 0], { eye: [0, 0, 1.6], look: [0, 0.97, -0.24] }, start)
  return alexey
}

test('the beam and Alexey’s reaction share the audio impact cue', () => {
  const alexey = atBench()
  assert.ok(alexey.act('railgun', () => 0))
  // Soundscape schedules the excerpt when the walker's line ends.
  const audio = start + saying(GESTURES.railgun.speech)
  const hit = audio + (8 - 5) // original recording hit minus excerpt start
  const lead = alexey.beamTime(audio)
  assert.ok(lead !== null && Math.abs(lead + RAILGUN.charge) < 1e-9)
  assert.equal(alexey.firing(hit - 0.001), false)
  assert.equal(alexey.flung(hit - 0.001).lift, 0)
  assert.equal(alexey.beamTime(hit), 0)
  assert.equal(starGrowth(alexey.beamTime(hit - 0.001)!), 0)
  assert.ok(starGrowth(alexey.beamTime(hit)!) > 0)
  assert.equal(alexey.firing(hit), true)
  assert.ok(alexey.flung(hit + 0.001).lift > 0)
  assert.equal(alexey.firing(hit + RAILGUN.beam - 0.001), true)
  assert.equal(alexey.firing(hit + RAILGUN.beam + 0.001), false)
  const reply = hit + recovery()
  assert.equal(alexey.line(reply - 0.001), null)
  assert.equal(alexey.line(reply + 0.001)?.text, GESTURES.railgun.answers[0])
})

test('firecrackers keep their own timing and never show the beam', () => {
  const alexey = atBench()
  assert.ok(alexey.act('firecrackers'))
  const audio = start + saying(GESTURES.firecrackers.speech)
  assert.equal(alexey.fuse(audio), 0)
  assert.equal(alexey.beamTime(audio), null)
  assert.equal(alexey.firing(audio + RAILGUN.charge), false)
})

test('each repeat hits immediately and carries the airborne pose through the new hit', () => {
  const alexey = atBench()
  const hit = start + saying(GESTURES.railgun.speech) + RAILGUN.charge
  const survey = (t: number) =>
    alexey.survey([0, 2, 0], { eye: [0, 0, 1.6], look: [0, 0.97, -0.24] }, t)
  assert.ok(alexey.act('railgun'))
  survey(hit - 0.001)
  assert.equal(alexey.act('railgun'), false)
  for (const t of [hit, hit + 0.2, hit + 0.35, hit + 1, hit + 4]) {
    survey(t)
    const before = alexey.flung(t)
    assert.deepEqual(alexey.offered, ['railgun'])
    assert.ok(alexey.act('railgun'))
    assert.equal(alexey.beamTime(t), 0)
    assert.equal(alexey.flung(t).lift, before.lift)
    assert.equal(alexey.flung(t).over, before.over)
    assert.ok(alexey.firing(t))
  }
  survey(hit + 40)
  assert.equal(alexey.offered.length, 4)
  assert.ok(alexey.act('railgun'))
  assert.ok((alexey.beamTime(hit + 40) ?? 0) < 0)
})
