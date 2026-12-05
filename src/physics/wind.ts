/**
 * A slow, random wind: each component an Ornstein–Uhlenbeck process, a random
 * walk pulled back toward calm, so the air wanders but does not gust. One value
 * holds for the whole street; a glider is small next to the eddies of a city
 * block, so the air around it moves as one. No three.js.
 */

// The air forgets its direction over about half a minute: slow enough to read
// as a current to lean into, fast enough to change during a long glide.
const MEMORY = 30 // s
// A light breeze across the street, Beaufort 2; up and down drafts much weaker.
const SPREAD = { east: 2, north: 2, up: 0.4 } // m/s, standard deviation at rest

export interface Air {
  east: number
  north: number
  up: number
}

/** mulberry32: a small seeded generator, so a test can replay the same weather. */
function generator(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export class Wind {
  readonly air: Air = { east: 0, north: 0, up: 0 }
  private random: () => number

  constructor(seed = Date.now()) {
    this.random = generator(seed)
    // Start from the steady state, not from calm, so the first glide already drifts.
    for (const key of Object.keys(SPREAD) as (keyof Air)[])
      this.air[key] = SPREAD[key] * this.normal()
  }

  /** Box–Muller: a standard normal from two uniforms. */
  private normal(): number {
    const u = 1 - this.random()
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * this.random())
  }

  /**
   * Advance dt by the exact OU update, x ← x·e^(−dt/τ) + σ·√(1 − e^(−2dt/τ))·N,
   * which keeps the spread right at any frame rate.
   */
  step(dt: number): Air {
    const decay = Math.exp(-dt / MEMORY)
    const kick = Math.sqrt(1 - decay * decay)
    for (const key of Object.keys(SPREAD) as (keyof Air)[])
      this.air[key] = this.air[key] * decay + SPREAD[key] * kick * this.normal()
    return this.air
  }
}
