import assert from 'node:assert/strict'
import { test } from 'node:test'
import { arrive, game, livingCosts, restart } from '../src/gameController.ts'
import type { Announcement } from '../src/gameState.ts'
import { agenda, PROMPTS } from '../src/street/agenda.ts'
import { DAY } from '../src/street/burnRate.ts'
import { custody, STAKE } from '../src/street/jensenAwareness.ts'

// One test, in order: the controller is the page's single game, so its phases happen once.
test('load, play, steal, sell, go broke, restart', () => {
  const tick = (dt: number) => game.run([livingCosts], null, dt)
  const heard: Announcement[] = []
  for (const kind of ['phase', 'stole', 'charged', 'restarted'] as const)
    game.on(kind, (news) => heard.push(news))

  tick(DAY)
  assert.equal(custody.situation.holdings.yuan, STAKE, 'no rent is due under the loader')
  assert.equal(restart(), false, 'nothing to restart yet')
  assert.equal(arrive(), true)

  custody.jensen(true, 1)
  custody.steal()
  assert.deepEqual(
    heard.slice(1).map((n) => n.kind),
    ['stole', 'charged'],
  )
  assert.equal(game.notice?.text, 'You swapped Jensen’s GPU for a CPU.')

  assert.deepEqual(agenda.prompt, PROMPTS[1], 'the theft moves the objective on')

  const sales: number[] = []
  game.on('sold', ({ yuan }) => sales.push(yuan))
  custody.shop('DEV BOARDS')
  custody.strike(custody.situation.deals[0])
  assert.deepEqual(sales, [custody.situation.takings])
  assert.equal(agenda.prompt, null, 'after the first sale the walker is on their own')

  // Lived until the stake is gone.
  for (let frame = 0; game.phase === 'playing' && frame < 1_000_000; frame++) tick(DAY)
  assert.equal(game.phase, 'gameover')
  assert.equal(custody.situation.holdings.yuan <= 0, true)

  assert.equal(restart(), true)
  assert.equal(game.phase, 'playing')
  assert.equal(custody.situation.holdings.yuan, STAKE)
  assert.equal(custody.situation.holdings.stock.gpu, 0)
  assert.deepEqual(agenda.prompt, PROMPTS[0])
  assert.deepEqual(
    heard.slice(-2).map((n) => n.kind),
    ['restarted', 'phase'],
    'the stores start over before play resumes',
  )
})
