// What people say when walked into: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { OUTCRIES, outcry } from '../src/street/outcry.ts'

test('a bump draws one of the outcries, 哎呀 among them', () => {
  assert.ok(OUTCRIES.includes('哎呀！'))
  for (let i = 0; i < 40; i++) assert.ok(OUTCRIES.includes(outcry(i, 12.3 + i)))
})

test('one bump keeps its line; different bumps vary', () => {
  assert.equal(outcry(3, 17.25), outcry(3, 17.25))
  const heard = new Set(Array.from({ length: 60 }, (_, k) => outcry(5, 10 + k * 0.7)))
  assert.ok(heard.size >= 3, `only ${[...heard].join(', ')}`)
})
