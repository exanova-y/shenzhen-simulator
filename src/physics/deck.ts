/**
 * The sampans as things to stand on: where each one is at a moment (the same
 * motion Sampan.tsx draws), the floor its hull, deck and canopy roof offer the
 * feet, and the canopy's posts, which the body cannot walk through. A boat
 * keeps its heading and only drifts back and forth along it and bobs, so a
 * rider is carried by its translation alone. No three.js.
 */
import { contains } from '../street/polygon.ts'
import type { Point } from '../street/types.ts'
import { WATER_LEVEL, type Boat } from '../street/water.ts'
import { STEP } from './collision.ts'

/** Plan of the hull, bow towards +x: 4.4 m long, 1.3 m in the beam. */
export const HULL: Point[] = [
  [-2.1, 0],
  [-1.5, 0.6],
  [1.2, 0.65],
  [2.3, 0],
  [1.2, -0.65],
  [-1.5, -0.6],
]
// Heights above the hull's keel, as Sampan.tsx builds it.
const GUNWALE = 0.5 // the hull's top
const BOARDS = 0.54 // the deck laid in the middle, 2.6 × 0.9 m
export const ROOF = 1.485 // the canopy's top, 1.9 × 1.25 m
const DRAFT = 0.05 // how far the keel sits below the water; was 0.15, raised so more hull shows
const BODY = 0.25 // m; the walker's half width, kept off the canopy's edge

/** Seconds each boat is offset by, so they do not drift in step. */
export const PHASE = 2.1

export interface Pose {
  /** street east, north of the boat's centre */
  at: Point
  /** height of the keel */
  z: number
  /** roll about the keel, radians */
  roll: number
}

/** Where boat number `index` is at clock time `time`. */
export function pose(boat: Boat, index: number, time: number): Pose {
  const t = time + index * PHASE
  const travel = boat.drift * Math.sin(t * 0.12)
  return {
    at: [
      boat.center[0] + Math.cos(boat.angle) * travel,
      boat.center[1] + Math.sin(boat.angle) * travel,
    ],
    z: WATER_LEVEL - DRAFT + 0.04 * Math.sin(t * 1.3),
    roll: 0.05 * Math.sin(t * 0.9),
  }
}

/** A street point in the boat's own frame: [along, across], metres from its centre. */
function local(boat: Boat, { at }: Pose, [x, y]: Point): Point {
  const [dx, dy] = [x - at[0], y - at[1]]
  const [c, s] = [Math.cos(boat.angle), Math.sin(boat.angle)]
  return [c * dx + s * dy, -s * dx + c * dy]
}

const under = ([u, v]: Point, half: Point, margin = 0) =>
  Math.abs(u + 0.05) <= half[0] + margin && Math.abs(v) <= half[1] + margin
const CANOPY: Point = [0.95, 0.625]

/**
 * The height a boat holds feet at `feet` up at street point `p`, or null off
 * its hull or out of reach: the canopy roof only from above, as with any floor
 * within a step of the feet.
 */
export function floor(boat: Boat, now: Pose, p: Point, feet: number): number | null {
  const q = local(boat, now, p)
  if (!contains(HULL, q)) return null
  const roof = now.z + ROOF
  if (under(q, CANOPY) && feet >= roof - STEP) return roof
  const top = now.z + (Math.abs(q[0]) <= 1.3 && Math.abs(q[1]) <= 0.45 ? BOARDS : GUNWALE)
  return top <= feet + STEP ? top : null
}

/** True if a body at `p` with feet at `feet` would stand inside the canopy, between its posts. */
export function walled(boat: Boat, now: Pose, p: Point, feet: number): boolean {
  const q = local(boat, now, p)
  return under(q, CANOPY, BODY) && feet < now.z + ROOF - STEP && feet > now.z - STEP
}

/** True if street point `p` is inside the boat's hull: somewhere a swimmer cannot be. */
export const hulled = (boat: Boat, now: Pose, p: Point) => contains(HULL, local(boat, now, p))
