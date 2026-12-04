// When the walker splashes: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Gait, RUN_BPM, WALK_BPM, type Footing } from '../src/physics/gait.ts'

const FRAME = 1 / 60

/** Cue kinds over `seconds` of frames in a fixed state. */
/** Cues over `seconds` of frames on one footing at one speed. */
function run(gait: Gait, seconds: number, footing: Footing, speed: number, running = false) {
  const cues: string[] = []
  for (let t = 0; t < seconds; t += FRAME) {
    const cue = gait.step({ footing, speed, fall: 0, running }, FRAME)
    if (cue) cues.push(cue.kind === 'step' ? cue.footing : cue.kind)
  }
  return cues
}
const enter = (gait: Gait, footing: Footing, fall: number) =>
  gait.step({ footing, speed: 6, fall, running: false }, FRAME)

test('standing still is silent, on ground and in water', () => {
  const gait = new Gait()
  enter(gait, 'stone', 0)
  assert.deepEqual(run(gait, 4, 'stone', 0), [])
  enter(gait, 'water', -2)
  assert.deepEqual(run(gait, 4, 'water', 0), [])
})

test('walking steps at 130 a minute, in the sound of the surface, and switches with it', () => {
  const gait = new Gait()
  enter(gait, 'stone', 0)
  const cues = [...run(gait, 4, 'stone', 6), ...run(gait, 4, 'wood', 6)]
  assert.ok(Math.abs(cues.length - (WALK_BPM / 60) * 8) <= 1, `${cues.length} steps in 8 s`)
  assert.ok(cues.slice(0, 5).every((c) => c === 'stone'))
  assert.ok(cues.slice(-5).every((c) => c === 'wood'))
  const running = run(gait, 4, 'stone', 24, true).length
  assert.ok(Math.abs(running - (RUN_BPM / 60) * 4) <= 1, `${running} running steps in 4 s`)
})

test('in the air, nothing; landing from a jump, one step', () => {
  const gait = new Gait()
  assert.deepEqual(run(gait, 2, null, 6), [])
  assert.equal(enter(gait, 'grass', -4)?.kind, 'step')
})

test('entering the water plunges once, harder from a jump', () => {
  const from = (fall: number) => {
    const gait = new Gait()
    enter(gait, 'stone', 0)
    return enter(gait, 'water', fall)
  }
  const step = from(-2)
  const jump = from(-5)
  assert.ok(step?.kind === 'plunge' && jump?.kind === 'plunge' && jump.strength > step.strength)
})

test('wading splashes at the walking pace, 130 a minute', () => {
  const gait = new Gait()
  enter(gait, 'stone', 0)
  enter(gait, 'water', -2)
  const cues = run(gait, 10, 'water', 6)
  assert.ok(Math.abs(cues.length - (WALK_BPM / 60) * 10) <= 1, `${cues.length} splashes in 10 s`)
  assert.ok(cues.every((c) => c === 'water'))
})

test('crossing a domain boundary rings the new domain once, at once', () => {
  const gait = new Gait()
  assert.equal(enter(gait, 'stone', 0), null, 'the start is not a crossing')
  run(gait, 1, 'stone', 6)
  const onto = enter(gait, 'wood', 0)
  assert.deepEqual(onto, { kind: 'step', footing: 'wood' })
  // No second ring while staying on the planks, even standing still.
  assert.deepEqual(run(gait, 2, 'wood', 0), [])
  // A jump that lands where it left crosses nothing; a soft landing is silent.
  run(gait, 0.5, null, 6)
  assert.equal(enter(gait, 'wood', -1), null)
  // Through the air into the water is a crossing: a plunge.
  run(gait, 0.3, null, 6)
  assert.equal(enter(gait, 'water', -3)?.kind, 'plunge')
  // And out again onto the paving: one stone step.
  assert.deepEqual(enter(gait, 'stone', 0), { kind: 'step', footing: 'stone' })
})
