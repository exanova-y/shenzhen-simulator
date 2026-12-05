/**
 * When the public address on the lake shore is on air, and how it is heard from
 * where the walker stands. Pure, so it runs under node:test without Web Audio.
 */
import { apart, type Cell } from '../physics/torus.ts'
import type { Point } from '../street/types.ts'

// Huaqiangbei repeats its public security announcement about every five minutes.
export const PERIOD = 300 // seconds, start to start
export const FIRST = 8 // seconds after sound starts: soon enough to be noticed on arrival

/** How a fixed sound source carries: its height and how its level falls with distance. */
export interface Source {
  /** metres above the paving */
  height: number
  /** linear gain within `near` */
  peak: number
  /** metres; heard at full level within this */
  near: number
  /** metres; faded to nothing here, so it never pops in */
  reach: number
}

// A horn loudspeaker on a pole, 4 m up, heard at full level beneath it and far down the street.
export const HORN: Source = { height: 4, peak: 0.8, near: 6, reach: 120 }

/** Seconds into the announcement at `time` seconds of sound, or null between broadcasts. */
export function onAir(time: number, length: number): number | null {
  if (time < FIRST) return null
  const into = (time - FIRST) % PERIOD
  return into < length ? into : null
}

export interface Reception {
  /** linear gain */
  level: number
  /** −1 left to 1 right */
  pan: number
}

/**
 * Level and stereo position of the post at street `at`, for a camera at three.js
 * `eye` turned `yaw` (radians, 0 facing north). Inverse distance, faded out at its reach.
 */
export function reception(
  at: Point,
  eye: { x: number; y: number; z: number },
  yaw: number,
  cell: Cell | null,
  { height, peak, near, reach }: Source = HORN,
): Reception {
  // Street y north is three.js −z.
  const dx = at[0] - eye.x
  const dz = -at[1] - eye.z
  const distance = apart(dx, height - eye.y, dz, cell)
  if (!(distance < reach)) return { level: 0, pan: 0 }
  const fade = 1 - (distance / reach) ** 2
  const level = peak * Math.min(1, near / Math.max(distance, 0.1)) * fade
  // The camera's right is (cos yaw, 0, −sin yaw). Near a torus seam the bearing is
  // taken to the copy in this cell, not the nearest image: a small error, briefly.
  const flat = Math.hypot(dx, dz) || 1
  const pan = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / flat
  return { level, pan: Math.max(-1, Math.min(1, pan)) }
}
