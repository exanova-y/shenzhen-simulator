// The narrator's gestures while speaking to Alexey: run with `npx tsx --test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CHOREOGRAPHY, gestures, LENGTH, pose, RISE } from '../src/scene/gesticulation.ts'
import { ALEXEY } from '../src/speeches.ts'
import { saying } from '../src/street/guzeyAudience.ts'
import { phrasing } from '../src/street/timeline.ts'

const line = ALEXEY.complain.speech
const seconds = saying(line)
const runs = gestures(line, seconds)

test('one move a phrase, in the choreography’s order, round again after the last', () => {
  assert.equal(runs.length, phrasing(line, seconds).length)
  runs.forEach(({ move }, k) => assert.equal(move, CHOREOGRAPHY[k % CHOREOGRAPHY.length]))
})

test('the arms stay up through the line and the hands rest still between moves', () => {
  const [first, second] = runs
  const between = (first.start + LENGTH[first.move] + second.start) / 2
  assert.ok(between > first.start + LENGTH[first.move])
  assert.deepEqual(pose(runs, seconds, between), { up: 1, right: 0, high: 0 })
  assert.equal(pose(runs, seconds, -1).up, 0)
  assert.equal(pose(runs, seconds, RISE).up, 1)
  assert.equal(pose(runs, seconds, seconds + 5).up, 0, 'down once done')
})

test('left-right goes left first; up-right goes up and right', () => {
  const at = (k: number, u: number) => pose(runs, seconds, runs[k].start + u * LENGTH[runs[k].move])
  assert.ok(at(1, 0.25).right < 0 && at(1, 0.75).right > 0)
  assert.ok(at(5, 0.5).right > 0 && at(5, 0.5).high > 0)
})

test('a short line keeps the arms up until its one move is done', () => {
  const short = gestures('hey!', 0.64)
  assert.equal(pose(short, 0.64, 0.9).up, 1)
})
