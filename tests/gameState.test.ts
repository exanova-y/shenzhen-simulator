import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GameState, type Announcement, type System } from '../src/gameState.ts'

test('the phase moves only along the allowed arrows', () => {
  const game = new GameState()
  assert.equal(game.phase, 'loading')
  assert.equal(game.transition('gameover'), false, 'a game cannot end before it loads')
  assert.equal(game.transition('playing'), true)
  assert.equal(game.transition('playing'), false, 'a second "loaded" changes nothing')
  assert.equal(game.transition('loading'), false)
  assert.equal(game.transition('gameover'), true)
  assert.equal(game.transition('playing'), true, 'restart')
})

test('a change of phase is announced with where it came from', () => {
  const game = new GameState()
  const heard: Announcement[] = []
  game.on('phase', (news) => heard.push(news))
  game.transition('gameover')
  game.transition('playing')
  assert.deepEqual(heard, [{ kind: 'phase', from: 'loading', to: 'playing' }])
})

test('listeners hear only their kind, until they stop', () => {
  const game = new GameState()
  const sales: number[] = []
  const stop = game.on('sold', ({ yuan }) => sales.push(yuan))
  game.announce({ kind: 'stole', item: 'gpu' })
  game.announce({ kind: 'sold', yuan: 9800 })
  stop()
  game.announce({ kind: 'sold', yuan: 1 })
  assert.deepEqual(sales, [9800])
})

test('a charge becomes the notice; other news leaves it', () => {
  const game = new GameState()
  let redraws = 0
  game.subscribe(() => redraws++)
  game.announce({ kind: 'charged', text: 'You climbed the tree.', points: 6 })
  assert.deepEqual(game.notice, { id: 1, text: 'You climbed the tree.', points: 6 })
  game.announce({ kind: 'sold', yuan: 9800 })
  assert.equal(game.notice?.id, 1)
  game.announce({ kind: 'charged', text: 'You climbed the tree.', points: 6 })
  assert.equal(game.notice?.id, 2, 'the same words twice are two notices')
  assert.equal(redraws, 3)
})

test('a system runs only in its own phases, in the order listed', () => {
  const game = new GameState()
  const ran: string[] = []
  const system = (name: string, phases: System<null>['phases']): System<null> => ({
    name,
    phases,
    update: () => void ran.push(name),
  })
  const systems = [system('rules', ['playing']), system('sensor', 'always')]
  game.run(systems, null, 0.016)
  assert.deepEqual(ran, ['sensor'], 'the rules wait for the load')
  game.transition('playing')
  game.run(systems, null, 0.016)
  assert.deepEqual(ran, ['sensor', 'rules', 'sensor'])
})
