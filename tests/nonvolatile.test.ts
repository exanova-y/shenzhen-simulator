// Tallies that carry from one visit to the next, and the charge for theft: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Ledger, START, THEFT, ledger } from '../src/street/irresponsibilityScore.ts'
import { Custody, PRICE, custody } from '../src/street/jensenAwareness.ts'
import { Nonvolatile, type Store } from '../src/street/nonvolatile.ts'

/** A stand-in for localStorage, shared by the "visits" of one test. */
const memory = (): Store => {
  const kept = new Map<string, string>()
  return { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => void kept.set(k, v) }
}

test('the irresponsibility score carries over to the next visit', () => {
  const store = memory()
  const first = new Ledger(store)
  assert.equal(first.shown, START)
  first.fine()
  first.climbed()
  assert.equal(new Ledger(store).shown, START + 11)
  assert.equal(new Ledger().shown, START, 'no store: a fresh start')
})

test('takings and cards in hand carry over; takings add up across visits', () => {
  const store = memory()
  for (let visit = 0; visit < 3; visit++) {
    const pockets = new Custody(() => {}, store)
    pockets.jensen(true, 10)
    pockets.steal()
    pockets.shop('DEV BOARDS')
    pockets.strike(pockets.situation.deals[0])
  }
  const back = new Custody(() => {}, store)
  assert.equal(back.situation.holdings.yuan, 3 * PRICE)
  back.jensen(true, 10)
  back.steal()
  assert.equal(
    new Custody(() => {}, store).situation.holdings.stock.gpu,
    1,
    'an unsold card is kept',
  )
})

test("swapping Jensen's card adds 20 to the score, with a notice", () => {
  assert.equal(THEFT, 20)
  const before = ledger.points
  custody.jensen(true, 10)
  assert.equal(custody.steal(), true)
  assert.equal(ledger.points - before, THEFT)
  assert.equal(ledger.notice?.points, THEFT)
})

test('unreadable or refused storage falls back without throwing', () => {
  const broken: Store = {
    getItem: () => {
      throw new Error('denied')
    },
    setItem: () => {
      throw new Error('denied')
    },
  }
  const cell = new Nonvolatile('k', broken)
  assert.equal(cell.read(7), 7)
  cell.write(1)
  const junk = memory()
  junk.setItem('k', 'not a number')
  assert.equal(new Nonvolatile('k', junk).read(7), 7)
})
