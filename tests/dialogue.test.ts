// The lakeside conversation's timeline: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { utterance } from '../src/street/dialogue.ts'

// Sample the timeline every tenth of a second over a long stretch.
const samples = Array.from({ length: 6000 }, (_, i) => i / 10).map((t) => ({
  t,
  now: utterance(t),
}))

test('silent on arrival, then talking sometimes but not always', () => {
  assert.equal(utterance(0), null)
  const talking = samples.filter(({ now }) => now).length / samples.length
  assert.ok(talking > 0.3 && talking < 0.85, `talking ${(talking * 100).toFixed(0)}% of the time`)
})

test('both speak, and turns alternate within a conversation', () => {
  const speakers = new Set(samples.map(({ now }) => now?.speaker).filter(Boolean))
  assert.deepEqual([...speakers].sort(), ['guzey', 'yudhister'])
  // Replies follow within a second; a longer silence is the gap between conversations.
  let last: (typeof samples)[number]['now'] = null
  let silence = 0
  for (const { now } of samples) {
    if (!now) silence += 0.1
    else {
      if (last && now.id !== last.id && silence < 1 && now.speaker === last.speaker) {
        assert.fail(`${now.speaker} answers themself: "${now.text}"`)
      }
      last = now
      silence = 0
    }
  }
})

test('a line keeps one id while it lasts, and elapsed time only grows', () => {
  for (let i = 1; i < samples.length; i++) {
    const [a, b] = [samples[i - 1].now, samples[i].now]
    if (a && b && a.id === b.id) assert.ok(b.elapsed > a.elapsed && a.text === b.text)
  }
})

test('Jensen says each of his 5 to 10 quotes in turn, alone and with pauses', async () => {
  const { said } = await import('../src/street/voice.ts')
  const heard = new Set<string>()
  let silent = 0
  for (let t = 0; t < 600; t += 0.1) {
    const now = said('jensen', t)
    if (now) heard.add(now.text)
    else silent++
    assert.equal(said('jensen', t)?.speaker ?? 'jensen', 'jensen')
    assert.equal(said('guzey', t)?.text === now?.text && now !== null, false)
  }
  assert.ok(heard.size >= 5 && heard.size <= 10, `${heard.size} quotes`)
  assert.ok(silent > 1000, 'he pauses between quotes')
})
