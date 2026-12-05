/**
 * Distant traffic horns as a stochastic process, with no Web Audio in it so it
 * can be tested: which vehicle honks, how (one tap, two, an impatient run, a
 * long lean), how far off, and when the next one comes. Every draw goes through
 * a `random` argument so tests can seed it.
 */

export type Vehicle = 'car' | 'truck' | 'moped'

/** One press of the horn: `at` seconds after the event starts, held for `hold` seconds. */
export interface Tap {
  at: number
  hold: number
}

export interface Honk {
  vehicle: Vehicle
  taps: Tap[]
  /** metres to the vehicle, along the path the sound travels round the towers */
  distance: number
  /** linear gain at the listener */
  gain: number
  /** low-pass corner in Hz: diffraction over and round the towers */
  cutoff: number
  /** stereo position, −1 left to 1 right */
  pan: number
  /** playback speed: a different car of the same make, or slight Doppler */
  rate: number
}

export type Random = () => number

const between = (random: Random, low: number, high: number) => low + random() * (high - low)
const pick = <T>(random: Random, weighted: [T, number][]): T => {
  let draw = random() * weighted.reduce((sum, [, weight]) => sum + weight, 0)
  for (const [value, weight] of weighted) if ((draw -= weight) < 0) return value
  return weighted[weighted.length - 1][0]
}

// Cars dominate: they are most of what is on the roads round the mall, and their
// two-tone horns carry body that a thin moped beep does not.
const MIX: [Vehicle, number][] = [
  ['car', 0.7],
  ['truck', 0.2],
  ['moped', 0.1],
]

/** Tap length range in seconds, and the longest lean; set by how the recordings were played. */
const HOLD: Record<Vehicle, { tap: [number, number]; lean: [number, number] }> = {
  car: { tap: [0.12, 0.3], lean: [0.8, 1.7] },
  truck: { tap: [0.25, 0.6], lean: [1.2, 2.6] },
  // A moped's horn button is rarely held: its takes are only ~0.5 s anyway.
  moped: { tap: [0.1, 0.22], lean: [0.35, 0.5] },
}

/** Relative horn strength: a truck's air horn is a few dB over a car's, a moped's well under. */
export const STRENGTH: Record<Vehicle, number> = { car: 1, truck: 1.3, moped: 0.55 }

export const NEAREST = 60 // metres: the nearest road edge across the block
export const FARTHEST = 220
export const LEVEL = 0.2 // linear gain of a car horn at NEAREST; the nearby scooter horn peaks at 0.4
const OPEN = 4500 // Hz cutoff at NEAREST
const SHADOW = 2600 // Hz at FARTHEST: kept above 2.5 kHz so the 300–800 Hz body is untouched

/** One tap, two, an impatient run of 3–5, or one long lean. */
export function pattern(vehicle: Vehicle, random: Random): Tap[] {
  const { tap, lean } = HOLD[vehicle]
  const shape = pick(random, [
    ['single', 0.35],
    ['double', 0.3],
    ['run', 0.17],
    ['lean', 0.18],
  ] as const)
  if (shape === 'lean') return [{ at: 0, hold: between(random, ...lean) }]
  const count = shape === 'single' ? 1 : shape === 'double' ? 2 : 3 + Math.floor(random() * 3)
  // A run is pressed faster and shorter than a deliberate double.
  const [low, high] = shape === 'run' ? [tap[0] * 0.7, tap[0] * 1.3] : tap
  const taps: Tap[] = []
  let at = 0
  for (let i = 0; i < count; i++) {
    const hold = between(random, low, high)
    taps.push({ at, hold })
    at += hold + between(random, 0.07, shape === 'run' ? 0.13 : 0.2)
  }
  return taps
}

/** Gain falls as 1/r (spherical spreading); the cutoff falls linearly as more tower is in the way. */
export function propagate(distance: number): { gain: number; cutoff: number } {
  const r = Math.min(FARTHEST, Math.max(NEAREST, distance))
  const depth = (r - NEAREST) / (FARTHEST - NEAREST)
  return { gain: LEVEL * (NEAREST / r), cutoff: OPEN + (SHADOW - OPEN) * depth }
}

/** A whole honk event for one vehicle. */
export function honk(random: Random, vehicle: Vehicle = pick(random, MIX)): Honk {
  const distance = between(random, NEAREST, FARTHEST)
  const { gain, cutoff } = propagate(distance)
  return {
    vehicle,
    taps: pattern(vehicle, random),
    distance,
    gain: gain * STRENGTH[vehicle],
    cutoff,
    pan: between(random, -0.8, 0.8),
    rate: between(random, 0.96, 1.04),
  }
}

export const MEAN_GAP = 10 // seconds between events on average
export const MIN_GAP = 2.5
export const MAX_GAP = 35

/**
 * Seconds until the next event: exponential, so arrivals are a Poisson process
 * and never settle into a beat, clamped so there is no pile-up and no long dead air.
 */
export function gap(random: Random): number {
  const draw = -MEAN_GAP * Math.log(1 - random())
  return Math.min(MAX_GAP, Math.max(MIN_GAP, draw))
}

export const ANSWER = 0.3 // chance another driver honks back, as in a jam
/** Seconds after an event starts that an answer comes, or null for none. */
export function answer(random: Random): number | null {
  return random() < ANSWER ? between(random, 0.8, 2.6) : null
}

/** How long an event lasts, to the end of its last tap. */
export const span = (taps: Tap[]) => Math.max(...taps.map(({ at, hold }) => at + hold))
