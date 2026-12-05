// Lifting a phone, buying a screw set, taking it apart and selling the parts: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Sight } from '../src/physics/boresight.ts'
import { Custody } from '../src/street/jensenAwareness.ts'
import { hand, slots } from '../src/street/hand.ts'
import { Retort, type Bystander } from '../src/street/retort.ts'
import { deals, ITEMS, PARTS, TARIFF, type Stock } from '../src/street/economics.ts'
import { DURATION, Teardown } from '../src/street/teardown.ts'

const empty = (): Stock => Object.fromEntries(ITEMS.map((item) => [item, 0])) as Stock
const north: Sight = { eye: [0, 0, 1.6], look: [0, 1, 0] }

test('anyone on a phone can be robbed of it, once; only a reader can be told off', () => {
  const people: Bystander[] = [{ position: [0, 2], height: 1.7, phone: 'call' }]
  let taken = 0
  const retort = new Retort(
    () => {},
    () => taken++,
  )
  retort.survey(people, north, 0)
  assert.equal(retort.candidate, 0)
  assert.equal(retort.remarkable, false, 'a caller is not scrolling')
  assert.equal(retort.snatch(), true)
  assert.equal(taken, 1)
  assert.equal(retort.line(0, 0.5), '!!')
  assert.equal(retort.bereft(0), true)
  retort.survey(people, north, 1)
  assert.equal(retort.candidate, null, 'nothing left to take')
  assert.equal(retort.snatch(), false)
})

test('a screw set is offered only to someone with a phone and none, and only if they can pay', () => {
  const stock = { ...empty(), phone: 1 }
  const [offer] = deals('PHONE REPAIR', stock, 0)
  assert.equal(offer.yuan, TARIFF['PHONE REPAIR'].screws)
  assert.equal(offer.affordable, false)
  assert.equal(deals('PHONE REPAIR', stock, 100)[0].affordable, true)
  assert.deepEqual(deals('PHONE REPAIR', { ...stock, screws: 1 }, 100), [])
  assert.deepEqual(deals('PHONE REPAIR', empty(), 100), [])
})

test('the bar fills over 30 s while held and starts again when let go', () => {
  const bar = new Teardown()
  assert.equal(bar.progress(5), 0)
  bar.hold(10)
  bar.hold(12) // still held: a repeat does not restart it
  assert.equal(bar.progress(10 + DURATION / 2), 0.5)
  bar.release()
  assert.equal(bar.progress(10 + DURATION), 0)
  bar.hold(100)
  assert.equal(bar.progress(100 + DURATION + 1), 1)
})

test('a phone comes apart into one of each part, sold one kind at a time, from the hand', () => {
  const pockets = new Custody()
  pockets.pocket('phone')
  assert.equal(pockets.situation.canDismantle, false)
  pockets.pocket('screws')
  assert.equal(pockets.dismantle(), true)
  const { stock } = pockets.situation.holdings
  assert.equal(stock.phone, 0)
  assert.equal(stock.screws, 1, 'the screw set is kept')
  for (const part of PARTS) assert.equal(stock[part], 1)

  pockets.shop('PHONE REPAIR')
  const row = TARIFF['PHONE REPAIR']
  let takings = 0
  for (const part of PARTS) {
    // Slots close up as kinds sell out, so the part is found afresh each time.
    hand.select(slots(pockets.situation.holdings.stock).indexOf(part))
    const [sale] = pockets.situation.deals
    assert.equal(sale.yuan, row[part], part)
    assert.equal(pockets.strike(sale), true)
    takings += sale.yuan
  }
  assert.equal(takings, 277 + 600 + 297 + 100 + 200 + 140 + 34)
  for (const part of PARTS) assert.equal(pockets.situation.holdings.stock[part], 0)
})

test('a shop buys only what is in hand, and only if its trade deals in it', () => {
  const stock = { ...empty(), gpu: 2, oled: 1 }
  assert.equal(deals('CHIPS WHOLESALE', stock, 0).length, 0, 'empty hand: nothing to sell')
  const [cards] = deals('CHIPS WHOLESALE', stock, 0, 'gpu')
  assert.equal(cards.yuan, 2 * TARIFF['CHIPS WHOLESALE'].gpu, 'every card in hand goes')
  assert.deepEqual(cards.change, { gpu: -2 })
  assert.equal(deals('CHIPS WHOLESALE', stock, 0, 'oled').length, 0, 'not a trade in panels')
  assert.equal(deals('LED DISPLAYS', stock, 0, 'oled')[0].yuan, TARIFF['LED DISPLAYS'].oled)
})
