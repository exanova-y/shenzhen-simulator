import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chirp } from '../src/street/octobotChirps.ts'

const minute = (bot: number, swimming = false) =>
  Array.from({ length: 600 }, (_, k) => chirp(bot, k / 10, swimming, null))

test('an octobot chirps now and then, and is quiet most of the time', () => {
  for (let bot = 0; bot < 10; bot++) {
    const said = minute(bot).filter(Boolean).length / 600
    assert.ok(said < 0.4, `octobot ${bot} talks ${(said * 100).toFixed(0)}% of the time`)
  }
  const anyone = Array.from({ length: 10 }, (_, bot) => minute(bot).some(Boolean))
  assert.ok(anyone.filter(Boolean).length >= 5, 'most octobots say something within a minute')
})

test('a chirp holds steady while it is shown, rather than flickering', () => {
  const said = minute(3).concat(minute(7))
  for (let k = 1; k < said.length; k++)
    if (said[k] && said[k - 1]) assert.equal(said[k], said[k - 1])
})

test('it greets someone it has just started following', () => {
  assert.ok(chirp(0, 10.5, false, 10))
  assert.ok(['<3', ':)', '👋 :)', '💖', 'hi :D'].includes(chirp(0, 10.5, false, 10)!))
})

test('run into, it says uwu, ah! or :(, ahead of anything else, then goes back to chirping', async () => {
  const { BUMPED } = await import('../src/street/octobotChirps.ts')
  const said = chirp(0, 20, false, 19.5, 19)!
  assert.ok(BUMPED.includes(said))
  assert.equal(chirp(0, 21.5, false, null, 19), said, 'the same line for the whole bump')
  assert.ok(!BUMPED.includes(chirp(0, 30, false, null, 19) ?? ''))
  const reactions = new Set(Array.from({ length: 60 }, (_, k) => chirp(k % 10, k, false, null, k)))
  assert.equal(reactions.size, 3, 'all three reactions come up')
})

test('now and then, on land, an octobot says a quote, and every quote has a voice', async () => {
  const { QUOTES } = await import('../src/street/octobotChirps.ts')
  const { VOCALIZATIONS } = await import('../src/street/octobotVoice.ts')
  const heard = new Set<string>()
  for (let bot = 0; bot < 10; bot++)
    for (let t = 0; t < 1800; t += 0.5) {
      const line = chirp(bot, t, false, null)
      if (line && QUOTES.includes(line)) heard.add(line)
    }
  assert.equal(heard.size, QUOTES.length, 'each quote comes up within half an hour')
  for (const quote of QUOTES) assert.ok(VOCALIZATIONS[quote], `"${quote}" has a clip`)
  for (let t = 0; t < 600; t += 0.5) assert.ok(!QUOTES.includes(chirp(2, t, true, null) ?? ''))
})
