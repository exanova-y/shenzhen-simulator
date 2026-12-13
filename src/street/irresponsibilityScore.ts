/**
 * The walker's irresponsibility score: 50 to start, up with every annoyance (5
 * for a bump into someone, 6 for a tree climbed, an angry reply in retort.ts)
 * and down 5 for every minute that passes. Uncapped above, floored at zero: a
 * careless walker climbs without end, a careful one settles at 0 and no lower,
 * so good time banked cannot pay for later mischief in advance. It carries over from
 * one visit to the next (nonvolatile.ts): a reload is not an amnesty. A plain store that React subscribes to; the frame loop writes
 * to it without re-rendering anything until the whole number shown changes.
 * No three.js.
 */
import type { System } from '../gameState.ts'
import { ascents } from '../physics/climb.ts'
import { jolt } from '../physics/jolt.ts'
import type { Throng } from '../physics/throng.ts'
import { tumbles } from '../physics/tumble.ts'
import { browserStore, Nonvolatile, type Store } from './nonvolatile.ts'

export const START = 50
export const FINE = 5 // points added per bump
export const RATE = 5 / 60 // points taken off per second: 5 a minute
export const FALL = 1 // points added per fall off a tree: a skill issue, not a crime
export const CLIMB = 6 // points added per tree climbed: the trees are the street's, not a playground
export const THEFT = 20 // points added per card swapped out of Jensen's hand: theft, not mischief
export const SNATCH = 50 // points added per phone taken from a pedestrian's hand: a person, not a billionaire
export const PILFER = 10 // points added per book taken from Alexey's hand: petty, and he will buy another

export class Ledger {
  points: number
  /** the last thing charged worth telling the walker, with its change to the score */
  notice: { text: string; points: number; id: number } | null = null
  private listeners = new Set<() => void>()
  private memory: Nonvolatile

  /** `store` keeps the score between visits; without one (as under test) each ledger starts afresh. */
  constructor(store: Store | null = null) {
    this.memory = new Nonvolatile('irresponsibility', store)
    // max: a score saved below zero before the floor existed starts at it.
    this.points = Math.max(0, this.memory.read(START))
  }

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

  /** Swapping Jensen's graphics card for a CPU (custody.ts). */
  stole(): void {
    this.notice = {
      text: 'You swapped Jensen’s GPU for a CPU.',
      points: THEFT,
      id: (this.notice?.id ?? 0) + 1,
    }
    this.change(THEFT)
  }

  /** Taking a pedestrian's phone out of their hand (retort.ts). */
  snatched(): void {
    this.notice = { text: 'You stole their phone.', points: SNATCH, id: (this.notice?.id ?? 0) + 1 }
    this.change(SNATCH)
  }

  /** Taking the book out of Alexey's hand (guzeyAudience.ts). */
  pilfered(): void {
    this.notice = {
      text: 'You stole Alexey’s book.',
      points: PILFER,
      id: (this.notice?.id ?? 0) + 1,
    }
    this.change(PILFER)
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
    this.points = Math.max(0, this.points + by)
    if (this.shown === before) return
    // Written only when the shown score moves, not every frame of accrue.
    this.memory.write(this.points)
    for (const listener of this.listeners) listener()
  }
}

/** The one walker's ledger: a module value, since the scene writes it and the page shows it. */
export const ledger = new Ledger(browserStore)

/**
 * The walker's conscience, each frame: time earns points back, bumps cost them. A bump is
 * read from what the street already does about one: a walker newly turning to
 * look at the viewer (their heed is reset on first contact) or a scooter
 * knocking into them (the jolt that shakes the view). Climbing a tree costs too,
 * once per climb begun from the ground, and so does falling off one (tumble.ts).
 */
export function conscience(throng: Throng, book: Ledger = ledger): System<unknown> {
  let seen: { heeds: number[]; jolt: number; climbs: number; falls: number } | null = null
  return {
    name: 'conscience',
    phases: ['playing'],
    update(_, dt) {
      book.accrue(Math.min(dt, 0.1))
      const heeds = throng.agents.map((a) => a.heedUntil)
      const last = seen
      seen = { heeds, jolt: jolt.at, climbs: ascents.count, falls: tumbles.count }
      if (!last) return
      heeds.forEach((until, i) => {
        if (until !== last.heeds[i]) book.fine()
      })
      if (jolt.at !== last.jolt) book.fine()
      for (let k = last.climbs; k < ascents.count; k++) book.climbed()
      for (let k = last.falls; k < tumbles.count; k++) book.fell()
    },
  }
}
