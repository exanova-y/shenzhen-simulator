// The cost of living, the stake and starting over: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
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
