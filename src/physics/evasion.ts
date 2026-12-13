// Getting out of a moped's way: seeing where a moving thing will pass, and stepping off its
// path in time. No three.js.
import type { Point } from '../street/types.ts'
import { image, type Cell } from './torus.ts'

/** Something moving that is best not stood in front of. */
export interface Hazard {
  position: Point
  /** m/s, street axes */
  velocity: Point
}

// Seconds ahead a moped's path is watched: at a moped's 5–6 m/s, about 15 m of street.
const LOOKAHEAD = 2.8
/** Metres: a moped's half length, for bumping into it. */
export const MOPED = 1
/** Metres off a moped's path an octobot keeps (its 0.7 m body, the moped's half width, air). */
export const BERTH = 2.4
/** How much faster than its usual pace an octobot dashes out of a moped's way. */
export const DASH = 1.6
// Slower than this and it is parked or crawling: walked round like anything else, not fled.
const MOVING = 0.8

/**
 * The way to step to get off the path of whichever moving hazard will pass nearest soonest,
 * as a unit vector; null if none will pass within `clearance` metres in the next few seconds.
 * The step is straight out from the path, to whichever side `at` is already on.
 */
export function escape(
  at: Point,
  hazards: Hazard[],
  cell: Cell | null,
  clearance: number,
): Point | null {
  let soonest = Infinity
  let away: Point | null = null
  for (const { position, velocity } of hazards) {
    const [vx, vy] = velocity
    const speed2 = vx * vx + vy * vy
    if (speed2 < MOVING * MOVING) continue
    // Where `at` is from the hazard, and when the hazard passes closest to it.
    const [rx, ry] = image(cell, [at[0] - position[0], at[1] - position[1]])
    const t = (rx * vx + ry * vy) / speed2
    if (t < 0 || t > LOOKAHEAD || t >= soonest) continue
    // How far off the path `at` is at that moment, perpendicular to it.
    const [ox, oy] = [rx - vx * t, ry - vy * t]
    const miss = Math.hypot(ox, oy)
    if (miss > clearance) continue
    soonest = t
    // Dead ahead: step to the hazard's left.
    const speed = Math.sqrt(speed2)
    away = miss > 1e-3 ? [ox / miss, oy / miss] : [-vy / speed, vx / speed]
  }
  return away
}
