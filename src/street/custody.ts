/**
 * What the walker is carrying, and where they could take something or get rid
 * of it. Jensen's graphics card can be taken from his hand; a new one
 * manifests there soon after, and can be taken in turn. Any storefront will
 * buy them, no questions asked. A store like the ledger: the
 * frame loop says who and what is within reach, the page offers the action
 * and shows the inventory, Jensen reads whether he has been robbed. No three.js.
 */

export const REACH = 4 // metres: close enough to grab a card held out, or lean into a shop
// Yuan a Huaqiangbei counter pays for a flagship card with no box and no receipt.
export const PRICE = 9800
// Seconds. After a theft his hand is empty for RESTOCK, then a new card grows into it over
// MANIFEST; it can be taken once it is whole. Long enough to see the hand empty.
export const RESTOCK = 2
export const MANIFEST = 0.8

/** How much of a card is in Jensen's hand at clock `now`, 0 (none) to 1 (whole). */
export function manifested(robbedAt: number | null, now: number): number {
  if (robbedAt === null) return 1
  return Math.min(1, Math.max(0, (now - robbedAt - RESTOCK) / MANIFEST))
}

export interface Holdings {
  /** graphics cards on hand */
  gpus: number
  /** cash from what was sold */
  yuan: number
}

/** The state the page draws from; replaced, never mutated, so React sees each change. */
export interface Situation {
  holdings: Holdings
  /** Jensen is within reach with a whole card in his hand */
  canSteal: boolean
  /** a storefront is within reach and there is a card to sell */
  canSell: boolean
  /** clock time a card was last taken, or null if Jensen has never been robbed */
  robbedAt: number | null
}

export class Custody {
  situation: Situation = {
    holdings: { gpus: 0, yuan: 0 },
    canSteal: false,
    canSell: false,
    robbedAt: null,
  }
  private nearJensen = false
  private nearShop = false
  private now = 0
  private listeners = new Set<() => void>()

  /** Each frame, from Jensen's boat: whether he is within reach, at clock `now`. */
  jensen(near: boolean, now: number): void {
    this.now = now
    this.nearJensen = near
    this.settle()
  }

  /** Each frame, from the shop frontage: whether a storefront is within reach. */
  shop(near: boolean): void {
    this.nearShop = near
    this.settle()
  }

  /** Takes the card out of Jensen's hand. False if he is out of reach or his hand is empty. */
  steal(): boolean {
    if (!this.situation.canSteal) return false
    const { holdings } = this.situation
    this.update({ holdings: { ...holdings, gpus: holdings.gpus + 1 }, robbedAt: this.now })
    return true
  }

  /** Sells one card over the nearest counter. False if no shop is near or nothing to sell. */
  sell(): boolean {
    if (!this.situation.canSell) return false
    const { gpus, yuan } = this.situation.holdings
    this.update({ holdings: { gpus: gpus - 1, yuan: yuan + PRICE } })
    return true
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private settle(): void {
    const { robbedAt, holdings } = this.situation
    const canSteal = this.nearJensen && manifested(robbedAt, this.now) === 1
    const canSell = this.nearShop && holdings.gpus > 0
    if (canSteal !== this.situation.canSteal || canSell !== this.situation.canSell)
      this.update({ canSteal, canSell })
  }

  private update(change: Partial<Situation>): void {
    this.situation = { ...this.situation, ...change }
    this.settle()
    for (const listener of this.listeners) listener()
  }
}

/** The one walker's pockets: a module value, since the scene writes it and the page shows it. */
export const custody = new Custody()
