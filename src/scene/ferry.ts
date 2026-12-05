/**
 * Riding the sampans: whoever stands on one is carried along as it drifts and
 * bobs, with no say in where it goes. The walk loop asks for the boats' floors
 * and walls each frame and is moved with the boat underfoot at the start of
 * the next. No three.js.
 */
import type { Relief } from '../physics/collision.ts'
import { keepClear } from '../physics/contact.ts'
import { floor, pose, walled, type Pose } from '../physics/deck.ts'
import { grounded, type Vertical } from '../physics/motion.ts'
import type { Boat } from '../street/water.ts'
import type { Point } from '../street/types.ts'

/** The boats afloat, set by Water.tsx; a module value because the boats and the walker live in different components. */
export const harbour: { boats: Boat[] } = { boats: [] }

/** What the feet are on, for the footsteps: the relief's answer, or planks on a boat. */
export type Footing = Pick<Relief, 'wet' | 'material'>

export class Ferry {
  private poses: Pose[] = []
  /** the boat whose hull gave the feet their floor last frame */
  private aboard: number | null = null

  /** Start of a frame at clock `time`: move a walker standing on a boat by its drift and bob since the last. */
  carry(eye: { x: number; z: number }, v: Vertical, time: number): void {
    const next = harbour.boats.map((boat, i) => pose(boat, i, time))
    const [was, now] = [this.poses[this.aboard ?? -1], next[this.aboard ?? -1]]
    if (was && now && grounded(v)) {
      // Street y north is three.js −z.
      eye.x += now.at[0] - was.at[0]
      eye.z -= now.at[1] - was.at[1]
      v.height += now.z - was.z
      v.floor += now.z - was.z
    }
    this.poses = next
  }

  /**
   * Where a step of (east, north) from `from` ends: slid along the relief,
   * clear of the pedestrians, and short of a canopy the body would walk into.
   */
  walk(from: Point, relief: Relief, [east, north]: Point, agents: Point[], feet: number): Point {
    const to = keepClear(from, relief.slide(from, east, north, feet), agents, feet)
    const hit = (p: Point) =>
      harbour.boats.some((boat, i) => this.poses[i] && walled(boat, this.poses[i], p, feet))
    return hit(to) && !hit(from) ? from : to
  }

  /** The floor at `p` for feet at `feet`: the relief's `ground`, or a boat's hull or roof above it. */
  floor(p: Point, feet: number, ground: number): number {
    this.aboard = null
    let best = ground
    harbour.boats.forEach((boat, i) => {
      const top = this.poses[i] && floor(boat, this.poses[i], p, feet)
      if (top != null && top >= best) [best, this.aboard] = [top, i]
    })
    return best
  }

  /** The relief as the footsteps hear it, but planks while on a boat. */
  footing(relief: Relief): Footing {
    return {
      wet: (p, feet) => this.aboard === null && relief.wet(p, feet),
      material: (p, at) => (this.aboard === null ? relief.material(p, at) : 'wood'),
    }
  }
}
