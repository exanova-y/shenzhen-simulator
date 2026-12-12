// The walker's irresponsibility score: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Ledger } from '../src/street/irresponsibilityScore.ts'

const minutes = (l: Ledger, m: number) => {
  for (let t = 0; t < m * 60; t += 1 / 60) l.accrue(1 / 60)
}

test('starts at 50; a bump adds 5; a minute takes 5 off', () => {
  const l = new Ledger()
  assert.equal(l.shown, 50)
  l.fine()
  assert.equal(l.shown, 55)
  minutes(l, 1)
  assert.equal(l.shown, 50)
})

test('climbing a tree adds 6', () => {
  const l = new Ledger()
  l.climbed()
  assert.equal(l.shown, 56)
})

test('a good reply lowers the score; an angry one raises it', () => {
  const l = new Ledger()
  l.award(3)
  assert.equal(l.shown, 47)
  l.award(-5)
  assert.equal(l.shown, 52)
})

test('uncapped above, floored at zero: a careful walker stops at 0', () => {
  const l = new Ledger()
  for (let k = 0; k < 12; k++) l.fine()
  assert.equal(l.shown, 110)
  minutes(l, 30)
  assert.equal(l.shown, 0)
  l.award(10)
  assert.equal(l.shown, 0)
  l.fine()
  assert.equal(l.shown, 5)
})

test('listeners hear only when the whole number shown changes', () => {
  const l = new Ledger()
  let heard = 0
  const stop = l.subscribe(() => heard++)
  minutes(l, 0.4)
  // 2 points off in 24 s: past 49.5 and 48.5 only.
  assert.equal(heard, 2)
  l.fine()
  assert.equal(heard, 3)
  stop()
  l.fine()
  assert.equal(heard, 3)
})

test('a climb leaves a notice of what it added; each climb a fresh one', () => {
  const l = new Ledger()
  // Read through a function: after asserting null, TypeScript would keep `l.notice` narrowed to null.
  const notice = () => l.notice
  assert.equal(notice(), null)
  l.climbed()
  assert.deepEqual(notice(), { text: 'You climbed the tree.', points: 6, id: 1 })
  l.climbed()
  assert.equal(notice()?.id, 2)
})
