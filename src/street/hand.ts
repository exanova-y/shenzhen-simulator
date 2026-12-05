/**
 * The inventory as a hotbar: SLOTS slots, one kind of thing to a slot (counts
 * stack), and one slot in the hand. What fills the selected slot is what the
 * walker holds, drawn in the bottom-right corner (Held.tsx). Picked with 1–8
 * or the mouse wheel. No three.js.
 */
import { ITEMS, type Item, type Stock } from './economics.ts'

// Eight, as a register file: fewer than there are kinds of thing to carry (tariff.ts),
// so a full pocket forces a sale before a ninth kind can be taken.
export const SLOTS = 8

/** The slots in order: each kind carried, in tariff order, then empties. */
export function slots(stock: Stock): (Item | undefined)[] {
  const carried = ITEMS.filter((item) => stock[item] > 0)
  return Array.from({ length: SLOTS }, (_, i) => carried[i])
}

/** Whether `stock` after `change` still fits in SLOTS slots. */
export function fits(stock: Stock, change: Partial<Stock>): boolean {
  const after = ITEMS.filter((item) => stock[item] + (change[item] ?? 0) > 0)
  return after.length <= SLOTS
}

export class Hand {
  /** the selected slot, 0 to SLOTS − 1 */
  slot = 0
  private listeners = new Set<() => void>()

  /** Selects slot `k`, wrapped into range, so the wheel can run past either end. */
  select(k: number): void {
    const slot = ((k % SLOTS) + SLOTS) % SLOTS
    if (slot === this.slot) return
    this.slot = slot
    for (const listener of this.listeners) listener()
  }

  /** What the hand holds out of `stock`, or undefined for an empty slot. */
  holding(stock: Stock): Item | undefined {
    return slots(stock)[this.slot]
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
}

/** The one walker's hand: a module value, like the pockets it reaches into. */
export const hand = new Hand()
