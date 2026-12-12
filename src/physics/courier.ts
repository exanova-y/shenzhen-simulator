/**
 * Delivery drones over paved Huaqiangbei: each flies from one stop to another (a
 * shop bay or a sampan's canopy), climbing to CRUISE, crossing in a staircase of
 * alternating east and north legs, and coming down on the stop. Flights are pure
 * functions of the clock, so a frame anywhere in a trip reads the same pose. No three.js.
 */
import { seeded } from '../street/polygon.ts'
import type { Point } from '../street/types.ts'
import type { Boat } from '../street/water.ts'
import { pose, ROOF } from './deck.ts'

export const CRUISE = 20 // metres above the street
export const RANGE = 500 // metres: the farthest horizontal trip
const NEAREST = 30 // metres: a hop shorter than this is not worth flying
const CLIMB = 3 // m/s up and down
const SPEED = 9 // m/s top speed on a leg
// Each leg eases in and out (smoothstep), so it takes 1.5× its length at top speed.
const EASE = 1.5
// Metres a zig and a zag cover between them: a map's block, give or take.
const STAIR = 60
const DWELL = 5 // seconds on a stop, the parcel changing hands
const SAMPAN = 0.25 // share of trips that end on a boat; there are three of them to 87 bays

export type Stop = { kind: 'bay'; at: Point } | { kind: 'boat'; boat: Boat; index: number }

/** Where a stop is on the map, ignoring a boat's drift. */
export const site = (stop: Stop): Point => (stop.kind === 'bay' ? stop.at : stop.boat.center)

/** Where a drone touches down on a stop at `time`: street x, y and height. */
export function pad(stop: Stop, time: number): [number, number, number] {
  if (stop.kind === 'bay') return [stop.at[0], stop.at[1], 0]
  const { at, z } = pose(stop.boat, stop.index, time)
  return [at[0], at[1], z + ROOF]
}

/** The corners of a staircase from a to b: alternate legs along x then y, about STAIR a pair. */
export function zigzag(a: Point, b: Point): Point[] {
  const steps = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / STAIR))
  const [dx, dy] = [(b[0] - a[0]) / steps, (b[1] - a[1]) / steps]
  const corners: Point[] = [a]
  for (let k = 1; k <= steps; k++) {
    corners.push([a[0] + dx * k, a[1] + dy * (k - 1)], [a[0] + dx * k, a[1] + dy * k])
  }
  // A leg of zero length (due north or east) is no corner at all.
  const last = corners.length - 1
  return corners.filter(
    (p, i) => i === 0 || i === last || Math.hypot(...sub(p, corners[i - 1])) > 0.01,
  )
}

const sub = (p: Point, q: Point): Point => [p[0] - q[0], p[1] - q[1]]
const smooth = (u: number) => u * u * (3 - 2 * u)
const clamp = (u: number) => Math.min(1, Math.max(0, u))

export interface Flight {
  from: Stop
  to: Stop
  /** clock seconds it lands on `from` and starts to dwell */
  start: number
  corners: Point[]
  /** seconds each leg takes */
  legs: number[]
}

export function plan(from: Stop, to: Stop, start: number): Flight {
  const corners = zigzag(site(from), site(to))
  const legs = corners.slice(1).map((p, i) => (EASE * Math.hypot(...sub(p, corners[i]))) / SPEED)
  return { from, to, start, corners, legs }
}

const ASCENT = CRUISE / CLIMB // seconds; the pads are within a couple of metres of the street
const cruising = (f: Flight) => f.legs.reduce((a, b) => a + b, 0)
/** Clock seconds the drone lands on `to`. */
export const landing = (f: Flight) => f.start + DWELL + 2 * ASCENT + cruising(f)

export interface Attitude {
  at: [number, number, number]
  /** radians from east: where the nose points */
  heading: number
  /** 0 standing, 1 at top speed: how far it leans into the leg */
  lean: number
}

/** Where the drone on flight `f` is at clock `time`. */
export function fly(f: Flight, time: number): Attitude {
  const { corners, legs } = f
  const leg = (i: number) => sub(corners[Math.min(i + 1, corners.length - 1)], corners[i])
  const first = Math.atan2(leg(0)[1], leg(0)[0])
  let t = time - f.start - DWELL
  if (t < ASCENT) {
    // Riding a boat while it dwells; drifting from where it left the boat to the first corner as it rises.
    const [x, y, z] = pad(f.from, f.start + DWELL + Math.min(t, 0))
    const u = smooth(clamp(t / ASCENT))
    const [cx, cy] = corners[0]
    const at: [number, number, number] = [x + (cx - x) * u, y + (cy - y) * u, z + (CRUISE - z) * u]
    return { at, heading: first, lean: 0 }
  }
  t -= ASCENT
  for (let i = 0; i < legs.length; i++) {
    if (t >= legs[i]) {
      t -= legs[i]
      continue
    }
    const u = t / legs[i]
    const [dx, dy] = leg(i)
    const s = smooth(u)
    const at: [number, number, number] = [corners[i][0] + dx * s, corners[i][1] + dy * s, CRUISE]
    // Leaning hardest mid-leg, where smoothstep's speed peaks; upright at each corner.
    return { at, heading: Math.atan2(dy, dx), lean: 4 * u * (1 - u) }
  }
  // Down onto where the stop is now: a boat has drifted since the trip was planned.
  const end = corners[corners.length - 1]
  const last = leg(Math.max(0, corners.length - 2))
  const [x, y, z] = pad(f.to, time)
  const u = smooth(clamp(t / ASCENT))
  return {
    at: [end[0] + (x - end[0]) * u, end[1] + (y - end[1]) * u, CRUISE + (z - CRUISE) * u],
    heading: Math.atan2(last[1], last[0]),
    lean: 0,
  }
}

/** A fleet of delivery drones handed trips one after another, each starting where the last ended. */
export class Dispatch {
  readonly flights: Flight[]
  private random: () => number

  private bays: Stop[]
  private boats: Stop[]

  constructor(bays: Stop[], boats: Stop[], count: number, seed = 7) {
    this.bays = bays
    this.boats = boats
    this.random = seeded(seed)
    // Staggered back into the past, so the fleet is already spread over its trips at load.
    this.flights = Array.from({ length: count }, () => {
      const from = this.pick(this.bays)
      return plan(from, this.next(from), -this.random() * 60)
    })
  }

  private pick = (stops: Stop[]) => stops[Math.floor(this.random() * stops.length)]

  /** A stop within RANGE of `from`, a sampan now and then; any other bay if none is. */
  next(from: Stop): Stop {
    const near = (s: Stop) => {
      const d = Math.hypot(...sub(site(s), site(from)))
      return s !== from && d >= NEAREST && d <= RANGE
    }
    const boats = this.boats.filter(near)
    const pool = boats.length && this.random() < SAMPAN ? boats : this.bays.filter(near)
    return pool.length ? this.pick(pool) : from
  }

  /** Hands each drone that has landed its next trip. */
  step(time: number): void {
    this.flights.forEach((f, i) => {
      if (time >= landing(f)) this.flights[i] = plan(f.to, this.next(f.to), landing(f))
    })
  }
}
