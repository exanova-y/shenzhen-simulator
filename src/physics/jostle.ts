/**
 * Bodies that overlap are pushed apart sideways, along each walker's route
 * normal, so nobody is shoved backwards along their own path. The viewer does
 * not budge. No three.js.
 */
import type { Point } from '../street/types.ts'
import { CONTACT, type Viewer } from './contact.ts'
import type { Pose } from './pacing.ts'

/** What jostling needs of a walker: where the route is, and how far off it they stand. */
export interface Jostled {
  pose: Pose
  offset: number
}

const at = (a: Jostled, offset: number): Point => [
  a.pose.point[0] + a.pose.normal[0] * offset,
  a.pose.point[1] + a.pose.normal[1] * offset,
]

/** Pushes overlapping bodies apart along their route normals, in place. */
export function separate(agents: Jostled[], viewer: Viewer | null): void {
  const push = (a: Jostled, from: Point, share: number, tie: number) => {
    const p = at(a, a.offset)
    const gap = Math.hypot(p[0] - from[0], p[1] - from[1])
    if (gap >= CONTACT) return
    // Head-on, the normal has no component along the gap: break the tie by index.
    const along =
      gap > 1e-6
        ? ((p[0] - from[0]) * a.pose.normal[0] + (p[1] - from[1]) * a.pose.normal[1]) / gap
        : 0
    const side = Math.abs(along) > 0.2 ? Math.sign(along) : tie
    a.offset += side * (CONTACT - gap) * share
  }
  for (let i = 0; i < agents.length; i++) {
    if (viewer) push(agents[i], viewer.position, 1, 1)
    for (let j = i + 1; j < agents.length; j++) {
      const pi = at(agents[i], agents[i].offset)
      const pj = at(agents[j], agents[j].offset)
      push(agents[i], pj, 0.5, 1)
      push(agents[j], pi, 0.5, -1)
    }
  }
}
