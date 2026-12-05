// The eight-slot hotbar and what the hand holds: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Custody } from '../src/street/jensenAwareness.ts'
import { fits, Hand, slots, SLOTS } from '../src/street/hand.ts'
import { ITEMS, PARTS, type Stock } from '../src/street/economics.ts'

const empty = () => Object.fromEntries(ITEMS.map((i) => [i, 0])) as Stock

test('there are eight slots, filled in tariff order, counts stacking', () => {
  const stock = { ...empty(), phone: 2, gpu: 1 }
  const s = slots(stock)
  assert.equal(SLOTS, 8)
  assert.equal(s.length, 8)
  assert.deepEqual(s.slice(0, 3), ['gpu', 'phone', undefined])
})

test('a ninth kind does not fit, but more of a kind already carried does', () => {
  const stock = empty()
  for (const item of ITEMS.slice(0, 8)) stock[item] = 1
  assert.equal(fits(stock, { [ITEMS[8]]: 1 }), false)
  assert.equal(fits(stock, { [ITEMS[0]]: 1 }), true)
  assert.equal(fits(stock, { [ITEMS[0]]: -1, [ITEMS[8]]: 1 }), true, 'a swap frees its slot')
})

test('the hand holds what is in the selected slot; the wheel wraps', () => {
  const hand = new Hand()
  const stock = { ...empty(), phone: 1, screws: 1 }
  assert.equal(hand.holding(stock), 'phone')
  hand.select(1)
  assert.equal(hand.holding(stock), 'screws')
  hand.select(2)
  assert.equal(hand.holding(stock), undefined, 'an empty slot is an empty hand')
  hand.select(-1)
  assert.equal(hand.slot, SLOTS - 1)
})

test('a phone will not come apart, nor a card be taken, into full pockets', () => {
  const pockets = new Custody()
  pockets.pocket('phone')
  pockets.pocket('phone')
  pockets.pocket('screws')
  // A gpu, phones and screws: one teardown makes 1 + 1 + 1 + 7 = 10 kinds, too many.
  pockets.jensen(true, 0)
  assert.equal(pockets.steal(), true)
  assert.equal(pockets.dismantle(), false)
  assert.equal(pockets.situation.holdings.stock.phone, 2, 'nothing changed')
  const full = new Custody()
  for (const part of PARTS) full.pocket(part)
  full.pocket('screws')
  assert.equal(full.pocket('phone'), false)
  full.jensen(true, 0)
  assert.equal(full.steal(), false)
  assert.equal(full.situation.holdings.stock.gpu, 0)
})
