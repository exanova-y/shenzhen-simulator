/**
 * What the walker is carrying, and where they could take something or get rid
 * of it. Jensen's graphics card is swapped for a CPU from the back of his boat;
 * he holds the CPU, none the wiser, until a new card manifests in its place.
 * Phones lifted from pedestrians (retort.ts) come apart, given a screw set, into
 * parts. Shops deal by their trade's row of the tariff. A store like the ledger:
 * the frame loop says who and what is within reach, the page offers the action
 * and shows the inventory, Jensen reads whether he has been robbed. Everything
 * carried, and the cash, carries over between visits. No three.js.
 */
import { ledger } from './irresponsibilityScore.ts'
import { fits, hand } from './hand.ts'
import { manifested } from './jensenRestock.ts'
import { browserStore, Nonvolatile, type Store } from './nonvolatile.ts'
import {
  deals,
  ITEMS,
  PARTS,
  TARIFF,
  type Deal,
  type Item,
  type Stock,
  type Trade,
} from './economics.ts'

export { MANIFEST, manifested, RESTOCK } from './jensenRestock.ts'

export const REACH = 4 // metres: along the sight line to Jensen, or from a shop window
export const STAKE = 200 // yuan a newcomer arrives in Shenzhen with
// Yuan the dev-board counters pay for a flagship card with no box and no receipt; others vary.
export const PRICE = TARIFF['DEV BOARDS'].gpu
// A phone taken apart: one of each part out of it.
export const TEARDOWN: Partial<Stock> = {
  phone: -1,
  ...Object.fromEntries(PARTS.map((p) => [p, 1])),
}

// Storage keys: cards were kept as "gpus" before there was anything else to carry.
const KEY = (item: Item) => (item === 'gpu' ? 'gpus' : `stock.${item}`)

export interface Holdings {
  stock: Stock
  /** cash, in every visit so far */
  yuan: number
}

/** The state the page draws from; replaced, never mutated, so React sees each change. */
export interface Situation {
  holdings: Holdings
  /** Jensen is under the crosshair within reach with a whole card in his hand */
  canSteal: boolean
  /** what the counter within reach offers, empty away from shops */
  deals: Deal[]
  /** a phone and a screw set: one can be taken apart */
  canDismantle: boolean
  /** clock time a card was last taken, or null if Jensen has never been robbed */
  robbedAt: number | null
  /** clock time of the last sale, or null: the page shows its takings for a moment */
  soldAt: number | null
  /** yuan the last sale brought in */
  takings: number
}

export class Custody {
  situation: Situation
  private kept: Map<Item | 'yuan', Nonvolatile>
  private nearJensen = false
  private counter: Trade | null = null
  private now = 0
  private listeners = new Set<() => void>()
  private stole: () => void
  private stake: number

  /**
   * `stole` is told of each card taken (the ledger charges for it); `store` keeps
   * the holdings between visits, and without one (as under test) the pockets start empty;
   * `stake` is the cash a newcomer arrives with.
   */
  constructor(stole: () => void = () => {}, store: Store | null = null, stake = 0) {
    this.stole = stole
    this.stake = stake
    // Cash is kept as "cash" since newcomers were staked; "yuan" held the takings before, and
    // a returning walker keeps them on top of the stake.
    const takings = new Nonvolatile('yuan', store).read(0)
    this.kept = new Map([['yuan', new Nonvolatile('cash', store)]])
    for (const item of ITEMS) this.kept.set(item, new Nonvolatile(KEY(item), store))
    const stock = Object.fromEntries(ITEMS.map((i) => [i, this.kept.get(i)!.read(0)])) as Stock
    const holdings = { stock, yuan: this.kept.get('yuan')!.read(stake + takings) }
    this.situation = {
      ...{ holdings, canSteal: false, deals: [], canDismantle: false },
      ...{ robbedAt: null, soldAt: null, takings: 0 },
    }
    // A shop buys only what is in hand, so picking another slot changes what is on offer.
    hand.subscribe(() => this.settle())
  }

  /** Each frame, from Jensen's boat: whether the crosshair is on him within reach, at clock `now`. */
  jensen(near: boolean, now: number): void {
    this.now = now
    this.nearJensen = near
    this.settle()
  }

  /** Each frame, from the shop frontage: the trade of the counter within reach, or null. */
  shop(trade: Trade | null): void {
    if (trade === this.counter) return
    this.counter = trade
    this.settle()
  }

  /** Swaps the card in Jensen's hand for a CPU. False if he is not aimed at or holds no card. */
  steal(): boolean {
    if (!this.situation.canSteal || !this.restock({ gpu: 1 }, 0, { robbedAt: this.now }))
      return false
    this.stole()
    return true
  }

  /** A phone lifted from someone's hand goes in the pocket, if a slot has room. */
  pocket(item: Item): boolean {
    return this.restock({ [item]: 1 }, 0)
  }
  /** Strikes one of the counter's deals. False if it is no longer on offer or cannot be paid. */
  strike(deal: Deal): boolean {
    const open = this.situation.deals.find((d) => d.label === deal.label)
    if (!open?.affordable) return false
    const sale = open.yuan > 0 ? { soldAt: this.now, takings: open.yuan } : {}
    return this.restock(open.change, open.yuan, sale)
  }

  /** Takes a phone apart into one of each part; the screw set is kept. False if they won't fit. */
  dismantle(): boolean {
    if (!this.situation.canDismantle) return false
    return this.restock(TEARDOWN, 0)
  }

  /** Pays out `yuan` for living (burn.ts): whole yuan, so the page redraws once a yuan. */
  spend(yuan: number): void {
    this.restock({}, -yuan)
  }

  /** Starts over: empty pockets and the stake again, Jensen's card back in his hand. */
  restart(): void {
    const stock = Object.fromEntries(ITEMS.map((i) => [i, 0])) as Stock
    this.update({ holdings: { stock, yuan: this.stake }, robbedAt: null, soldAt: null })
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  // False, changing nothing, when the result would not fit in the slots.
  private restock(change: Partial<Stock>, yuan: number, rest: Partial<Situation> = {}): boolean {
    const { stock, yuan: cash } = this.situation.holdings
    if (!fits(stock, change)) return false
    const next = { ...stock }
    for (const [item, n] of Object.entries(change) as [Item, number][]) next[item] += n
    this.update({ holdings: { stock: next, yuan: cash + yuan }, ...rest })
    return true
  }

  private settle(): void {
    const { robbedAt, holdings } = this.situation
    const canSteal = this.nearJensen && manifested(robbedAt, this.now) === 1
    const held = hand.holding(holdings.stock)
    const offers = this.counter ? deals(this.counter, holdings.stock, holdings.yuan, held) : []
    const canDismantle = holdings.stock.phone > 0 && holdings.stock.screws > 0
    const same = (a: Deal[], b: Deal[]) =>
      a.length === b.length &&
      a.every((d, i) => d.label === b[i].label && d.affordable === b[i].affordable)
    const s = this.situation
    if (canSteal !== s.canSteal || canDismantle !== s.canDismantle || !same(offers, s.deals))
      this.update({ canSteal, canDismantle, deals: offers })
  }

  private update(change: Partial<Situation>): void {
    this.situation = { ...this.situation, ...change }
    if (change.holdings) {
      this.kept.get('yuan')!.write(change.holdings.yuan)
      for (const item of ITEMS) this.kept.get(item)!.write(change.holdings.stock[item])
    }
    this.settle()
    for (const listener of this.listeners) listener()
  }
}

/** The one walker's pockets: a module value, since the scene writes it and the page shows it. */
export const custody = new Custody(() => ledger.stole(), browserStore, STAKE)
