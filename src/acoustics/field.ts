/**
 * Where the street makes sound and how loud each kind is at a listener, in
 * street metres (x east, y north). No three.js, no Web Audio.
 */
import { DETAIL_RANGE } from '../scene/flora.ts'
import { plant } from '../street/planting.ts'
import { stations } from '../street/polygon.ts'
import type { Point, Street } from '../street/types.ts'
import { canal } from '../street/water.ts'

export type Voice = 'water' | 'leaves'

interface Emitter {
  at: Point
  /** relative loudness: a tall tree rustles more than a shrub */
  weight: number
}

export type Field = Record<Voice, Emitter[]>

/** Loudness 0–1 and stereo pan −1 (left) … +1 (right). */
export interface Level {
  gain: number
  pan: number
}

// Silent beyond the distance at which plants are drawn at full detail, so
// what you can hear is what you can see in full.
export const AUDIBLE = DETAIL_RANGE[0]
const WATER_SPACING = 2 // metres between sample points along a bank
// Distance at which each source is heard at its full weight; nearer is not louder.
const REFERENCE = 3 // metres

/** Sound sources from the same generators the scene draws. */
export function field(street: Street): Field {
  const water = canal(street).basins.flatMap((ring) =>
    stations([...ring, ring[0]], WATER_SPACING, 0).map(({ point }) => ({ at: point, weight: 1 })),
  )
  const leaves = plant(street).plants.map(({ position, height }) => ({
    at: [position[0], position[1]] as Point,
    // Normalised to a 10 m tree; shrubs of ~1.3 m whisper.
    weight: height / 10,
  }))
  return { water, leaves }
}

/** Smooth window: 1 at the source, 0 at AUDIBLE, so sound ends where full detail does. */
export function falloff(distance: number): number {
  const t = Math.min(1, distance / AUDIBLE)
  return (1 - t) ** 3
}

/**
 * Geometric spreading of sound pressure inside that window. A tree is a point
 * source (amplitude ∝ 1/r); the canal is a long line source (∝ 1/√r), so it
 * carries further than any single tree.
 */
const SPREADING: Record<Voice, (distance: number) => number> = {
  water: (d) => Math.min(1, Math.sqrt(REFERENCE / d)),
  leaves: (d) => Math.min(1, REFERENCE / d),
}

/**
 * One voice at a listener facing `heading` (radians, 0 = north, clockwise).
 * Water is as loud as its nearest bank, since a canal is one source. Leaves add
 * up, since each tree rustles on its own, and saturate softly (1 − e^−sum) so a
 * grove is fuller than one tree but never clips.
 */
export function level(field: Field, voice: Voice, listener: Point, heading: number): Level {
  const sum = voice === 'leaves'
  // The listener's right hand, in street axes.
  const right: Point = [Math.cos(heading), -Math.sin(heading)]
  let gain = 0
  let side = 0
  let total = 0
  for (const { at, weight } of field[voice]) {
    const dx = at[0] - listener[0]
    const dy = at[1] - listener[1]
    const distance = Math.hypot(dx, dy)
    const g = falloff(distance) * SPREADING[voice](distance) * weight
    if (g === 0) continue
    gain = sum ? gain + g : Math.max(gain, g)
    // A source underfoot has no side.
    if (distance > 0.5) side += (g * (dx * right[0] + dy * right[1])) / distance
    total += g
  }
  return {
    gain: sum ? 1 - Math.exp(-gain) : Math.min(1, gain),
    // Partial pan only: a real head hears the far ear too.
    pan: total > 0 ? (0.8 * side) / total : 0,
  }
}
