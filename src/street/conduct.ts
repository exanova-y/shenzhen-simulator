/**
 * The walker's irresponsibility score: 50 to start, up with every annoyance (5
 * for a bump into someone, 6 for a tree climbed, an angry reply in retort.ts)
 * and down 5 for every minute that passes. Uncapped either way, so a careless
 * walker climbs and a careful one drifts down, past zero. A plain store that React subscribes to; the frame loop writes
 * to it without re-rendering anything until the whole number shown changes.
 * No three.js.
 */
export const START = 50
export const FINE = 5 // points added per bump
export const RATE = 5 / 60 // points taken off per second: 5 a minute
export const FALL = 1 // points added per fall off a tree: a skill issue, not a crime
export const CLIMB = 6 // points added per tree climbed: the trees are the street's, not a playground

export class Ledger {
  points = START
  /** the last thing charged worth telling the walker, with its change to the score */
  notice: { text: string; points: number; id: number } | null = null
  private listeners = new Set<() => void>()

  /** Whole points, as shown. Rounded, not floored: a score falling by tiny steps
   * would otherwise show 49 at 49.9999 from floating-point error. */
  get shown(): number {
    return Math.round(this.points)
  }

  /** A bump into someone. */
  fine(): void {
    this.change(FINE)
  }

  /**
   * Credit for something the walker said or did (see retort.ts), good being
   * positive: it lowers the irresponsibility score, and a negative one raises it.
   */
  award(points: number): void {
    this.change(-points)
  }

  /** Climbing one of the street's trees, charged once per climb. */
  climbed(): void {
    this.notice = { text: 'You climbed the tree.', points: CLIMB, id: (this.notice?.id ?? 0) + 1 }
    this.change(CLIMB)
  }

  /** Falling off one of the trees, from its trunk or its boughs. */
  fell(): void {
    this.notice = {
      text: 'You fell off the tree. Skill issue.',
      points: FALL,
      id: (this.notice?.id ?? 0) + 1,
    }
    this.change(FALL)
  }

  /** Time passing: dt seconds of good behaviour. */
  accrue(dt: number): void {
    this.change(-RATE * dt)
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private change(by: number): void {
    const before = this.shown
    this.points += by
    if (this.shown !== before) for (const listener of this.listeners) listener()
  }
}

/** The one walker's ledger: a module value, since the scene writes it and the page shows it. */
export const ledger = new Ledger()
