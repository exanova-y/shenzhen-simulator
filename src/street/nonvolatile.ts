/**
 * A number that outlives the session, as non-volatile memory outlives power-off:
 * kept in localStorage under one key. Used for the tallies that carry from one
 * visit to the next (the irresponsibility score, the takings). No React.
 */

export type Store = Pick<Storage, 'getItem' | 'setItem'>

/** The page's localStorage, or null where there is none (Node, under test). */
export const browserStore: Store | null = typeof localStorage === 'undefined' ? null : localStorage

export class Nonvolatile {
  private key: string
  private store: Store | null

  constructor(key: string, store: Store | null) {
    this.key = key
    this.store = store
  }

  /** The kept value, or `fallback` if there is none or it is not a finite number. */
  read(fallback: number): number {
    try {
      const kept = Number(this.store?.getItem(this.key) ?? NaN)
      return Number.isFinite(kept) ? kept : fallback
    } catch {
      return fallback
    }
  }

  write(value: number): void {
    try {
      this.store?.setItem(this.key, String(value))
    } catch {
      // Private windows may refuse storage; the tally then lasts only this session.
    }
  }
}
