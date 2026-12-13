// Alexey fainting after the complaint, Yudhister speaking: run with `npx tsx --test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SYNCOPE, syncope } from '../src/street/syncope.ts'
import { Audience } from '../src/street/guzeyAudience.ts'
import type { Sight, Vector } from '../src/physics/boresight.ts'
import { YUDHISTER } from '../src/speeches.ts'

test('Alexey goes over and sits up on his own within 10 s', () => {
  assert.equal(syncope(-1).over, 0)
  assert.equal(syncope(SYNCOPE.fall).over, 1, 'flat on his back')

  assert.deepEqual(syncope(5), { over: 1 })
  assert.equal(syncope(10).over, 0, 'up again')

  assert.ok(SYNCOPE.answer < 10)
})

test('only the complaint makes him faint, and he answers after coming round', () => {
  const seat: Vector = [0, 2, 0]
  const north: Sight = { eye: [0, 0, 1.6], look: [0, 0.97, -0.24] }
  const alexey = new Audience()
  alexey.survey(seat, north, 0)
  alexey.act('greet')
  assert.equal(alexey.swoon(2).over, 0)
  const later = new Audience()
  later.survey(seat, north, 0)
  later.act('complain', () => 0)
  const end = 53.76 // the recorded complaint's length
  assert.equal(later.swoon(end + 3).over, 1)
  assert.equal(later.line(end + 3), null, 'no answer while out cold')
  assert.ok(later.line(end + SYNCOPE.answer + 0.1), 'answers once up')
})

test('he goes over in half a second, and Yudhister says "Oh dear." as he does', () => {
  assert.equal(SYNCOPE.fall, 0.5)
  const seat: Vector = [0, 2, 0]
  const north: Sight = { eye: [0, 0, 1.6], look: [0, 0.97, -0.24] }
  const alexey = new Audience()
  alexey.survey(seat, north, 0)
  alexey.act('complain', () => 0)
  const end = 53.76
  assert.equal(alexey.aside(end + 0.3), null, 'not yet')
  assert.equal(YUDHISTER.faint, 'Oh dear.')
  assert.deepEqual(alexey.aside(end + SYNCOPE.oh + 0.1)?.text, YUDHISTER.faint)
  assert.equal(alexey.aside(end + SYNCOPE.oh + 0.1)?.speaker, 'yudhister')
})
