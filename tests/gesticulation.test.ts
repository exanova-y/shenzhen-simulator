// The narrator's gestures while speaking to Alexey: run with `npx tsx --test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gestures, LENGTH, pose, RISE } from '../src/scene/gesticulation.ts'
import { ALEXEY } from '../src/speeches.ts'
import { saying } from '../src/street/guzeyAudience.ts'

const line = ALEXEY.complain.speech
const seconds = saying(line)
const runs = gestures(line, seconds)

test('the complaint has one vertical gesture in each third of the recording', () => {
  assert.equal(runs.length, 3)
  runs.forEach(({ start, move }, i) => {
    assert.equal(move, 'up-down')
    assert.ok(start >= (i * seconds) / 3)
    assert.ok(start + LENGTH[move] <= ((i + 1) * seconds) / 3)
    const raised = pose(runs, seconds, start + LENGTH[move] * 0.25)
    const lowered = pose(runs, seconds, start + LENGTH[move] * 0.75)
    assert.ok(raised.high > 0 && lowered.high < 0)
    assert.equal(raised.right, 0)
    assert.equal(lowered.right, 0)
  })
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

test('a short line keeps the arms up until its one move is done', () => {
  const short = gestures('hey!', 0.64)
  assert.equal(pose(short, 0.64, 0.9).up, 1)
})
