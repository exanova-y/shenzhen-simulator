/**
 * Where a scooter goes when its lane runs out before its trip does. Lanes are
 * cut wherever the paving stops (a planter, a trunk, the lake), so one lane is
 * often shorter than a 250 m trip. The rider carries on along the nearest lane
 * that starts just ahead and runs the same way; with none, they turn round.
 * No three.js.
 */
import type { Point } from '../street/types.ts'
import { dot } from './contact.ts'

export const TRIP = [200, 300] // metres a rider travels before leaving the mall: 250 ± 50
const JOIN = 20 // metres; a lane starting further off than this is not the same way on
const ALIGN = 0.5 // cosine; within 60° of the way the rider was going

const unit = (a: Point, b: Point): Point => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]
}

/** A route that begins where `route` ends: onto the next lane ahead, else back the way it came. */
export function onward(lanes: Point[][], route: Point[]): Point[] {
  const end = route[route.length - 1]
  const going = unit(route[route.length - 2] ?? end, end)
  let best: Point[] | null = null
  let nearest = JOIN
  for (const lane of lanes)
    for (const way of [lane, lane.toReversed()]) {
      const gap = Math.hypot(way[0][0] - end[0], way[0][1] - end[1])
      const toward = gap > 1e-6 ? unit(end, way[0]) : going
      // Ahead (or under the wheels), and pointing on the same way.
      if (gap >= nearest || dot(toward, going) < 0 || dot(unit(way[0], way[1]), going) < ALIGN)
        continue
      ;[best, nearest] = [way, gap]
    }
  // Across the gap in a straight line, then down the next lane.
  if (best) return [end, ...best]
  return route.toReversed()
}

/** Point and unit normal at `along` metres down a route. */
export function station(route: Point[], marks: number[], along: number): [Point, Point] {
  let i = 1
  while (i < marks.length - 1 && marks[i] < along) i++
  const [a, b] = [route[i - 1], route[i]]
  const span = marks[i] - marks[i - 1] || 1
  const f = Math.min(1, (along - marks[i - 1]) / span)
  const u: Point = [(b[0] - a[0]) / span, (b[1] - a[1]) / span]
  return [
    [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f],
    [-u[1], u[0]],
  ]
}
