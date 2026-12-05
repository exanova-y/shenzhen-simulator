// The cost of living, the stake and starting over: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Agenda, PROMPTS } from '../src/street/agenda.ts'
import { Burn, DAILY, DAY } from '../src/street/burnRate.ts'
import { Custody, STAKE } from '../src/street/jensenAwareness.ts'

test('a newcomer arrives with the stake; cash drains 45 yuan a two-minute day', () => {
  assert.equal(STAKE, 200)
  assert.equal(DAILY, 45)
  assert.equal(DAY, 120)
  const pockets = new Custody(() => {}, null, STAKE)
  const burn = new Burn(pockets)
  for (let t = 0; t < DAY; t += 0.1) burn.tick(0.1)
  // A whole yuan at a time, so one may still be owed.
  assert.ok(Math.abs(pockets.situation.holdings.yuan - (STAKE - DAILY)) <= 1)
})

test('out of cash, the game is over, nothing more is spent, and a restart restakes', () => {
  const pockets = new Custody(() => {}, null, STAKE)
  pockets.jensen(true, 0)
  pockets.steal()
  const burn = new Burn(pockets)
  burn.tick((STAKE / DAILY) * DAY + 1)
  assert.equal(burn.broke, true)
  const left = pockets.situation.holdings.yuan
  burn.tick(1000)
  assert.equal(pockets.situation.holdings.yuan, left)
  burn.restart()
  assert.equal(burn.broke, false)
  assert.equal(pockets.situation.holdings.yuan, STAKE)
  assert.equal(pockets.situation.holdings.stock.gpu, 0)
})

test('the prompts move on: find Jensen, then what a GPU is for, then nothing', () => {
  const agenda = new Agenda()
  // Checked by stage, not wording: the words are prompts.json's to change.
  assert.deepEqual(agenda.prompt, PROMPTS[0])
  agenda.reach(1)
  assert.deepEqual(agenda.prompt, PROMPTS[1])
  agenda.reach(2)
  assert.equal(agenda.prompt, null)
  agenda.reach(1)
  assert.equal(agenda.prompt, null, 'no going back')
  agenda.restart()
  assert.equal(agenda.stage, 0)
})

test('every {name} in prompts.json is one the game fills in', async () => {
  const { PROMPTS } = await import('../src/street/prompts.ts')
  const known = new Set(['stake', 'daily', 'phone'])
  const lines = JSON.stringify(PROMPTS).match(/\{[\w ]+\}/g) ?? []
  for (const token of lines) assert.ok(known.has(token.slice(1, -1)), `unknown ${token}`)
})
