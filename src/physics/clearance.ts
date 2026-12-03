/**
 * Clearance for the crowd's routes: each route point is shifted sideways off
 * anything a pedestrian would walk through, and each leg between points is
 * checked whole. Routes are fixed, so this runs once when the crowd is laid out
 * and costs nothing per frame. No three.js.
 */
import type { Point } from '../street/types.ts'
import { STEP, type Relief } from './collision.ts'
import type { Solid } from './relief.ts'

export const BODY = 0.4 // metres; a cutout's shoulders and hands, with a little air
const MAX_SHIFT = 3 // metres either side of the lane a walker will detour
const DEPTH = 4 // halvings of a blocked leg before giving up: 6 m down to under 0.4 m
const EPSILON = 1e-3

/** A point on a lane and the lane's unit normal there, the direction it may shift in. */
export interface Station {
  point: Point
  normal: Point
}

interface Interval {
  lo: number
  hi: number
}

/** Twice the signed area: positive when the ring runs counter-clockwise. */
function orientation(ring: Point[]): number {
  let sum = 0
  for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i]
    const [bx, by] = ring[(i + 1) % ring.length]
    sum += ax * by - bx * ay
  }
  return Math.sign(sum) || 1
}

/**
 * The parameters t in [lo, hi] for which a body at p + v·t overlaps a convex
 * solid, or null if none. Each edge is a half-plane pushed out by BODY, giving
 * one linear constraint on t; together they are a one-dimensional linear
 * program, solved exactly by tightening the bounds (Cyrus–Beck clipping). The
 * pushed-out edges meet in mitred corners, so the test errs on the safe side.
 */
export function clip(p: Point, v: Point, ring: Point[], lo: number, hi: number): Interval | null {
  const turn = orientation(ring)
  for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i]
    const [bx, by] = ring[(i + 1) % ring.length]
    const length = Math.hypot(bx - ax, by - ay)
    if (length === 0) continue
    // Outward normal: to the right of the edge on a counter-clockwise ring.
    const nx = (turn * (by - ay)) / length
    const ny = (turn * -(bx - ax)) / length
    // Inside the pushed-out half-plane: n·(p + v·t − a) ≤ BODY, i.e. rate·t ≤ slack.
    const slack = BODY - (nx * (p[0] - ax) + ny * (p[1] - ay))
    const rate = nx * v[0] + ny * v[1]
    if (Math.abs(rate) < 1e-12) {
      if (slack < 0) return null
    } else if (rate > 0) hi = Math.min(hi, slack / rate)
    else lo = Math.max(lo, slack / rate)
    if (lo > hi) return null
  }
  return { lo, hi }
}

const convexity = new WeakMap<Point[], boolean>()

/** True if every turn round the ring is the same way: the clipping below needs it. */
function convex(ring: Point[]): boolean {
  const known = convexity.get(ring)
  if (known !== undefined) return known
  convexity.set(ring, turns(ring))
  return convexity.get(ring) as boolean
}

function turns(ring: Point[]): boolean {
  let sign = 0
  for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i]
    const [bx, by] = ring[(i + 1) % ring.length]
    const [cx, cy] = ring[(i + 2) % ring.length]
    const cross = Math.sign((bx - ax) * (cy - by) - (by - ay) * (cx - bx))
    if (cross === 0) continue
    if (sign !== 0 && cross !== sign) return false
    sign = cross
  }
  return true
}

/** Solids a pedestrian at street level cannot step onto. Non-convex ones (some buildings) are left to the lane planner. */
function obstacles(relief: Relief, a: Point, b: Point, reach: number): Solid[] {
  return relief
    .around(
      Math.min(a[0], b[0]) - reach,
      Math.min(a[1], b[1]) - reach,
      Math.max(a[0], b[0]) + reach,
      Math.max(a[1], b[1]) + reach,
    )
    .filter((s) => s.kind === 'mass' && s.top > STEP && convex(s.ring))
}

/**
 * The smallest sideways shift that clears every obstacle, or null. The blocked
 * shifts are a union of intervals, so the best free shift is 0 or just past one
 * of their ends: try those nearest first.
 */
function shift({ point, normal }: Station, relief: Relief, open: (p: Point) => boolean) {
  const reach = MAX_SHIFT + BODY
  const blocked = obstacles(relief, point, point, reach)
    .map((s) => clip(point, normal, s.ring, -MAX_SHIFT, MAX_SHIFT))
    .filter((range) => range !== null)
  const candidates = [0, ...blocked.flatMap(({ lo, hi }) => [lo - EPSILON, hi + EPSILON])]
    .filter((d) => Math.abs(d) <= MAX_SHIFT)
    .sort((a, b) => Math.abs(a) - Math.abs(b))
  for (const d of candidates) {
    if (blocked.some(({ lo, hi }) => d > lo && d < hi)) continue
    const p: Point = [point[0] + normal[0] * d, point[1] + normal[1] * d]
    if (open(p)) return p
  }
  return null
}

/** True if a body walking straight from a to b brushes an obstacle. */
function obstructed(a: Point, b: Point, relief: Relief): boolean {
  const v: Point = [b[0] - a[0], b[1] - a[1]]
  return obstacles(relief, a, b, BODY).some((s) => clip(a, v, s.ring, 0, 1) !== null)
}

/**
 * Clear runs along a lane. Each station is shifted; a leg that still clips
 * something is split at its middle station, shifted in turn, down to DEPTH
 * halvings. A station or leg that cannot be cleared ends the run there.
 */
export function clear(lane: Station[], relief: Relief, open: (p: Point) => boolean): Point[][] {
  const runs: Point[][] = []
  let run: Point[] = []
  let previous: { station: Station; point: Point } | null = null
  const close = () => {
    if (run.length > 1) runs.push(run)
    run = []
  }
  // Points to insert between two cleared stations, or null if the leg is impassable.
  const legs = (from: Station, a: Point, to: Station, b: Point, depth: number): Point[] | null => {
    if (!obstructed(a, b, relief)) return []
    if (depth === 0) return null
    const nx = from.normal[0] + to.normal[0]
    const ny = from.normal[1] + to.normal[1]
    const n = Math.hypot(nx, ny) || 1
    const middle: Station = {
      point: [(from.point[0] + to.point[0]) / 2, (from.point[1] + to.point[1]) / 2],
      normal: [nx / n, ny / n],
    }
    const m = shift(middle, relief, open)
    if (!m) return null
    const left = legs(from, a, middle, m, depth - 1)
    const right = left && legs(middle, m, to, b, depth - 1)
    return right && [...left, m, ...right]
  }
  for (const station of lane) {
    const point = shift(station, relief, open)
    if (!point) {
      close()
      previous = null
      continue
    }
    const between = previous && legs(previous.station, previous.point, station, point, DEPTH)
    if (previous && !between) close()
    run.push(...(between ?? []), point)
    previous = { station, point }
  }
  close()
  return runs
}
