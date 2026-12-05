/** Climbing trees: gripping a trunk, going up and down it, holding on. No three.js. */
import type { Point } from '../street/types.ts'
import { grounded, type Vertical } from './motion.ts'

const UP = 1.4 // m/s; a brisk climb, so a 12 m banyan's boughs (about 6 m) take some seconds
const DOWN = 2.2 // m/s; going down is quicker
// The trunk must be roughly ahead to climb it: within about 60° of where the walker faces.
const FACING = 0.5

/** Climbs begun from the ground, counted; a module value because the climb and the points live in different components. */
export const ascents = { count: 0 }

/**
 * Advances the walker one frame on a trunk, if they are on one; false when
 * ordinary gravity should apply instead. `trunk` is the centre of a trunk in
 * reach (Relief.grip), `heading` the unit direction faced, `forward` the W/S
 * axis (+1 W). Pushing W into a trunk ahead climbs; S climbs down; with
 * neither, the walker clings where they are. Stepping away from the trunk, or
 * reaching the floor or the boughs, hands back to gravity.
 */
export function climb(
  state: Vertical,
  at: Point,
  trunk: Point | null,
  heading: Point,
  forward: number,
  dt: number,
): boolean {
  if (!trunk || state.flying) return false
  const toward: Point = [trunk[0] - at[0], trunk[1] - at[1]]
  const ahead = (toward[0] * heading[0] + toward[1] * heading[1]) / (Math.hypot(...toward) || 1)
  const up = forward > 0 && ahead > FACING
  // On the ground, a trunk is only climbed on purpose; walking by or backing away is walking.
  if (grounded(state) && !up) return false
  if (grounded(state)) ascents.count++
  state.velocity = up ? UP : forward < 0 ? -DOWN : 0
  state.height += state.velocity * dt
  if (state.height <= state.floor) {
    state.height = state.floor
    state.velocity = 0
  }
  return true
}
