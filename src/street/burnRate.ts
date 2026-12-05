/**
 * The cost of living in Shenzhen: rent, noodles, the metro. Cash drains at a
 * steady rate while the walker is in the street; when none is left they cannot
 * afford the city and must start over. A store like the ledger: the frame loop
 * ticks it, the page shows the game over and restarts. No React, no three.js.
 */
import { custody, type Custody } from './jensenAwareness.ts'

export const DAY = 2 * 60 // real seconds in a Shenzhen day
export const DAILY = 45 // yuan a day: a bed in a shared flat in an urban village, and food
export const RATE = DAILY / DAY // yuan a second

export class Burn {
  /** out of cash: the game is over until restarted */
  broke = false
  // Yuan owed but not yet paid: cash is paid out a whole yuan at a time.
  private owed = 0
  private pockets: Custody
  private listeners = new Set<() => void>()

  constructor(pockets: Custody) {
    this.pockets = pockets
  }

  /** `dt` seconds lived. Nothing is spent once broke. */
  tick(dt: number): void {
    if (this.broke) return
    this.owed += RATE * dt
    const whole = Math.floor(this.owed)
    if (whole > 0) {
      this.owed -= whole
      this.pockets.spend(whole)
    }
    if (this.pockets.situation.holdings.yuan > 0) return
    this.broke = true
    this.notify()
  }

  /** A fresh start: the stake again, empty pockets. */
  restart(): void {
    this.owed = 0
    this.pockets.restart()
    this.broke = false
    this.notify()
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private notify(): void {
    for (const listener of this.listeners) listener()
  }
}

/** The one walker's living costs: a module value, like the pockets they drain. */
export const burn = new Burn(custody)
