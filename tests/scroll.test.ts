// Walkers scrolling the guards' feed: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { scrolling } from '../src/street/scrollPhone.ts'
import { FEED, SONGS } from '../src/street/vigil.ts'

const STEP = 0.01

test('five-second clips from the song library, a swipe between each, forever', () => {
  let playing = 0
  let swiping = 0
  for (let t = 0; t < 600; t += STEP) {
    const now = scrolling(3, t)
    if (!now) swiping++
    else {
      playing++
      assert.ok(now.offset >= 0 && now.offset < FEED.length)
      assert.ok(Number.isInteger(now.song) && now.song >= 0 && now.song < SONGS)
    }
  }
  const share = playing / (playing + swiping)
  const expected = FEED.length / (FEED.length + FEED.swipe)
  assert.ok(Math.abs(share - expected) < 0.01, `${share}`)
})

test('neighbours are out of step, and the songs vary', () => {
  const at = (i: number) => scrolling(i, 100)?.offset ?? -1
  assert.notEqual(at(0), at(1))
  const songs = new Set(Array.from({ length: 40 }, (_, k) => scrolling(0, k * 6.5 + 1)?.song))
  assert.ok(songs.size >= 3, `${songs.size} songs`)
})
