import type { Body, Sight, Vector } from './boresight.ts'
import { image, type Cell } from './torus.ts'

/** LOD 2 for interaction prompts, independent of face visibility and plant detail. */
export const PEOPLE_LOD2 = 8

/** Use the same copy for the frustum and the crosshair on a repeating street. */
export function nearestFeet(eye: Vector, feet: Vector, cell: Cell | null): Vector {
  if (!cell) return feet
  const [x, y] = image(cell, [feet[0] - eye[0], feet[1] - eye[1]])
  return [eye[0] + x, eye[1] + y, feet[2]]
}

/** Distance to the upright figure's axis. Measuring to the soles would shorten
 * the usable radius for standing players and people on raised walkways. */
export function inPeopleLod2({ eye }: Sight, { feet, height }: Body) {
  const up = eye[2] - feet[2]
  const vertical = Math.max(0, -up, up - height)
  return Math.hypot(eye[0] - feet[0], eye[1] - feet[1], vertical) <= PEOPLE_LOD2
}
