/**
 * Where the nearest electric scooter is and how it should sound: level from
 * distance, pitch from speed. Pure, so it runs under node:test without Web Audio.
 */
import { apart, type Cell } from '../physics/torus.ts'
import type { Scooter } from '../physics/swerve.ts'

const PEAK = 0.35 // linear gain alongside: under a footstep, the loop is mostly hiss and tires quickly
const NEAR = 2 // metres; closer than this, no louder
const RANGE = 30 // metres; further off, the street's own noise would mask it
const CRUISE = 6 // m/s heard at the recording's own pitch; the fleet rides 4.5–7
const RATE = [0.7, 1.2] // playback-rate limits, so a standing scooter does not drop to a growl
const ROLLING = 1.5 // m/s; slower than this the motor fades, a stalled rider is silent

export interface Approach {
  /** metres to the nearest scooter, Infinity with none */
  distance: number
  /** its ground speed in m/s */
  speed: number
}

/** The scooter nearest a viewer at three.js `eye`, on the torus's nearest image when it wraps. */
export function nearest(
  scooters: readonly Scooter[],
  eye: { x: number; y: number; z: number },
  cell: Cell | null,
): Approach {
  let best: Approach = { distance: Infinity, speed: 0 }
  for (const s of scooters) {
    // Street y north is three.js −z; scooters ride on the ground, y = 0.
    const distance = apart(s.position[0] - eye.x, -eye.y, -s.position[1] - eye.z, cell)
    if (distance < best.distance) best = { distance, speed: Math.hypot(...s.velocity) }
  }
  return best
}

/** Loop level 0…PEAK for a scooter `distance` metres off moving at `speed`. */
export function loudness({ distance, speed }: Approach): number {
  if (!(distance < RANGE)) return 0
  // Inverse distance, faded to zero at RANGE so the loop never pops in or out.
  const spread = Math.min(1, NEAR / Math.max(distance, 0.1))
  const edge = 1 - distance / RANGE
  return PEAK * spread * edge * Math.min(1, speed / ROLLING)
}

/** Playback rate for a scooter at `speed`: a faster motor whines higher. */
export function pitch(speed: number): number {
  return Math.min(RATE[1], Math.max(RATE[0], speed / CRUISE))
}
