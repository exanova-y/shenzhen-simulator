/**
 * Where a pedestrian is on their route at a given time: walked end to end and
 * back again at a steady speed. No three.js.
 */
import type { Walker } from '../street/crowd.ts'
import type { Point } from '../street/types.ts'

export interface Pose {
  /** on the route's centreline */
  point: Point
  /** unit direction of travel */
  heading: Point
  /** unit normal of the route segment, the same both ways, so a sideways offset survives a turnaround */
  normal: Point
  /** metres per second along the route */
  speed: number
}

/** Distance along the route to each of its points. */
export function milestones(route: Point[]): number[] {
  const marks = [0]
  for (let i = 1; i < route.length; i++) {
    marks.push(
      marks[i - 1] + Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]),
    )
  }
  return marks
}

/** The pose at time t (seconds), given the route's milestones. */
export function pace(walker: Walker, marks: number[], t: number): Pose {
  const length = marks[marks.length - 1]
  // Out and back: a sawtooth folded into a triangle wave.
  const lap = (walker.start + t * walker.speed) % (2 * length)
  const returning = lap > length
  const along = returning ? 2 * length - lap : lap
  let i = 1
  while (i < marks.length - 1 && marks[i] < along) i++
  const [ax, ay] = walker.route[i - 1]
  const [bx, by] = walker.route[i]
  const span = marks[i] - marks[i - 1] || 1
  const f = (along - marks[i - 1]) / span
  const ux = (bx - ax) / span
  const uy = (by - ay) / span
  const sign = returning ? -1 : 1
  return {
    point: [ax + (bx - ax) * f, ay + (by - ay) * f],
    heading: [ux * sign, uy * sign],
    normal: [-uy, ux],
    speed: walker.speed,
  }
}
