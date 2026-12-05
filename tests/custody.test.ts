// Stealing Jensen's card and reselling it: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Custody, MANIFEST, PRICE, RESTOCK, manifested } from '../src/street/custody.ts'
import { custody } from '../src/street/custody.ts'
import { CURSE, QUOTES, RUIN } from '../src/street/monologue.ts'
import { said } from '../src/street/voice.ts'

test('the card can only be taken within reach of Jensen, and not from an empty hand', () => {
  const pockets = new Custody()
  assert.equal(pockets.steal(), false)
  pockets.jensen(true, 10)
  assert.equal(pockets.situation.canSteal, true)
  assert.equal(pockets.steal(), true)
  assert.equal(pockets.situation.holdings.gpus, 1)
  assert.equal(pockets.situation.robbedAt, 10)
  assert.equal(pockets.situation.canSteal, false)
  assert.equal(pockets.steal(), false)
  assert.equal(pockets.situation.holdings.gpus, 1)
})

test('after a theft another card manifests in his hand, and can be taken in turn', () => {
  const pockets = new Custody()
  pockets.jensen(true, 10)
  pockets.steal()
  assert.equal(manifested(10, 10 + RESTOCK / 2), 0, 'hand empty at first')
  assert.ok(manifested(10, 10 + RESTOCK + MANIFEST / 2) > 0, 'growing in')
  pockets.jensen(true, 10 + RESTOCK + MANIFEST / 2)
  assert.equal(pockets.steal(), false, 'not until it is whole')
  pockets.jensen(true, 10 + RESTOCK + MANIFEST)
  assert.equal(pockets.situation.canSteal, true)
  assert.equal(pockets.steal(), true)
  assert.equal(pockets.situation.holdings.gpus, 2)
  assert.equal(pockets.situation.robbedAt, 10 + RESTOCK + MANIFEST)
})

test('a shop buys the card only when there is one to sell', () => {
  const pockets = new Custody()
  pockets.shop(true)
  assert.equal(pockets.situation.canSell, false)
  assert.equal(pockets.sell(), false)
  pockets.jensen(true, 0)
  pockets.steal()
  assert.equal(pockets.situation.canSell, true)
  assert.equal(pockets.sell(), true)
  assert.deepEqual(pockets.situation.holdings, { gpus: 0, yuan: PRICE })
  assert.equal(pockets.situation.canSell, false)
})

test('nothing is sold away from a shop', () => {
  const pockets = new Custody()
  pockets.jensen(true, 0)
  pockets.steal()
  pockets.shop(false)
  assert.equal(pockets.sell(), false)
  assert.equal(pockets.situation.holdings.gpus, 1)
})

test('robbed, Jensen curses, says the company is thirty days from the end, then his quotes at random', () => {
  const order = (from: number, to: number) => {
    const lines: string[] = []
    for (let t = from; t < to; t += 0.25) {
      const text = said('jensen', t)?.text
      if (text && text !== lines.at(-1)) lines.push(text)
    }
    return lines
  }
  const before = order(0, 300)
  assert.ok(new Set(before).size > 3, 'his usual quotes before')

  custody.jensen(true, 100)
  custody.steal()
  const after = order(100, 100 + 9 * 25)
  assert.deepEqual(after.slice(0, 2), [CURSE, RUIN], 'the curse, then the ruin')
  // Then the rest of his roster, every quote of it, each once before any repeats.
  const roster = after.slice(2, QUOTES.length)
  const rest = QUOTES.filter((q) => q !== CURSE && q !== RUIN)
  assert.deepEqual([...roster].sort(), [...rest].sort())
  // In a different order from his usual round.
  const usual = before.filter((q) => rest.includes(q)).slice(0, roster.length)
  assert.notDeepEqual(roster, usual)
})
