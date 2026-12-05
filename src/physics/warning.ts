/**
 * Whether someone is in a scooter's way: the viewer or any walker. No three.js.
 */
import type { Point } from '../street/types.ts'
import { dot, type Viewer } from './contact.ts'

const WARN_RANGE = 14 // metres; further off, nobody is yet in the way
const HORIZON = 2.5 // seconds ahead a rider looks
const MISS = 1.3 // metres; a closest pass nearer than this calls for the horn

/**
 * True if `body` will pass within MISS of a rider at `position` going down its
 * lane `course` at `speed`, within HORIZON seconds. Judged on the lane, not the
 * weave: a swing to one side is not a change of course, and judging the weaving
 * velocity would raise the alarm only about a second ahead.
 */
export function inWay(position: Point, course: Point, speed: number, body: Viewer): boolean {
  const rel: Point = [position[0] - body.position[0], position[1] - body.position[1]]
  if (Math.hypot(...rel) >= WARN_RANGE) return false
  const relV: Point = [course[0] * speed - body.velocity[0], course[1] * speed - body.velocity[1]]
  const closing = dot(rel, relV)
  if (closing >= 0) return false
  const t = -closing / dot(relV, relV)
  return t < HORIZON && Math.hypot(rel[0] + relV[0] * t, rel[1] + relV[1] * t) < MISS
}

// m/s; walking down the lane the rider's way faster than this is going with the traffic.
const SAME_WAY = 0.3

/**
 * True unless `body` is walking the same way as a rider on unit `course`. A
 * courier yells at someone the scooter is heading into, not at someone it is
 * overtaking; one standing still is heading into it.
 */
export function oncoming(course: Point, body: Viewer): boolean {
  return dot(course, body.velocity) <= SAME_WAY
}
