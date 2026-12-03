/** Bodies meeting bodies: who is on course to bump, and keeping the walker out of people. No three.js. */
import type { Point } from '../street/types.ts'

export const BODY = 0.35 // metres; a cutout's half-width at the hands
export const CONTACT = 2 * BODY
const MARGIN = 0.25 // metres of air wanted between two passing people
export const NOTICE = 6 // metres; nearer than this, someone on a collision course is noticed
const RADIUS = 0.3 // metres; the first-person walker's shoulders, as in collision.ts
// Separation holds people at CONTACT from the viewer, so a little slack is needed to count a touch.
const TOUCH = BODY + RADIUS + 0.1 // metres between centres: shoulders brushing
const HEAD = 1.6 // metres; feet higher than a pedestrian's head clear them

/** The viewer as the crowd sees them. */
export interface Viewer {
  position: Point
  velocity: Point
}

/** Whether the viewer and the body at q are touching. Flying or standing on a planter does not count. */
export function touching(viewer: Viewer, q: Point, slack = 0): boolean {
  return Math.hypot(q[0] - viewer.position[0], q[1] - viewer.position[1]) < TOUCH + slack
}

export const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1]

/** Whether two bodies are converging to pass closer than contact plus margin, within notice. */
export function onCourse(p: Point, v: Point, q: Point, w: Point): boolean {
  const rel: Point = [q[0] - p[0], q[1] - p[1]]
  const relV: Point = [w[0] - v[0], w[1] - v[1]]
  const closing = dot(rel, relV)
  if (closing >= 0 || Math.hypot(...rel) > NOTICE) return false
  // Closest approach on straight lines: time −rel·v/|v|², then the gap left at that time.
  const t = -closing / dot(relV, relV)
  return Math.hypot(rel[0] + relV[0] * t, rel[1] + relV[1] * t) < CONTACT + MARGIN
}

/** How far the walker at p sinks into the nearest of the given bodies; 0 or less if clear. */
function depth(p: Point, bodies: Point[]): number {
  let deepest = -Infinity
  for (const q of bodies)
    deepest = Math.max(deepest, BODY + RADIUS - Math.hypot(q[0] - p[0], q[1] - p[1]))
  return deepest
}

/**
 * Keeps the walker out of people: a stride that sinks further into someone is
 * cut back to whichever single axis does not, else cancelled. Never deeper, so
 * someone who walks into you can be stepped away from. Feet above head height
 * (on a planter, in flight) pass over everyone.
 */
export function keepClear(from: Point, to: Point, bodies: Point[], feet: number): Point {
  if (feet > HEAD) return to
  const limit = Math.max(0, depth(from, bodies)) + 1e-6
  const options: Point[] = [to, [to[0], from[1]], [from[0], to[1]]]
  return options.find((p) => depth(p, bodies) <= limit) ?? from
}
