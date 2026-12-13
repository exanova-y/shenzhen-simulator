// The civic loudspeaker post on the lake shore: where it stands and the ground it takes up.
import { stations } from './polygon.ts'
import type { Point, Street } from './types.ts'

/**
 * Picked by probing the real relief: about three shopfronts (≈21 m) north of where it
 * first stood beside the walk's start, so the broadcast no longer drowns out Alexey and
 * Yudhister's talk on the lakeside bench (28 m away now, 7 m before). Open paving with
 * nothing else standing on it and no crowd or scooter lane within 4 m.
 */
const SPOT: Point = [8, 27]

export interface Post {
  at: Point
  /** rad; the sign faces along the mall axis, read by people walking either way */
  facing: number
}

/** The post, its sign turned to face along the nearest stretch of the mall axis. */
export function post(street: Street): Post {
  let facing = Math.PI / 2
  let best = Infinity
  for (const axis of street.paths.filter((p) => p.kind === 'axis')) {
    for (const { point, along } of stations(axis.line, 2, 0)) {
      const d = Math.hypot(point[0] - SPOT[0], point[1] - SPOT[1])
      if (d < best) [best, facing] = [d, Math.atan2(along[1], along[0])]
    }
  }
  return { at: SPOT, facing }
}

// Metres, in the post's own frame (x along `facing`, y across): board, legs and the
// loudspeaker pole beside them, as one block the walker cannot pass through.
// The board is 2.4 m wide with the pole 1.55 m off its centre (scene/PsaLoudspeaker.tsx).
export const BOARD = { width: 2.4, bottom: 0.9, legOverhang: 0.06, legRadius: 0.035 }
export const POLE = { across: 1.55, height: 4.4, radius: 0.07 }
const left = -(BOARD.width / 2 + BOARD.legOverhang + BOARD.legRadius)
const right = POLE.across + POLE.radius
const BLOCK = { depth: 0.4, width: right - left, offset: (right + left) / 2 }

/** Ground outline of the board and pole. */
export function footprint({ at, facing }: Post): Point[] {
  const [cos, sin] = [Math.cos(facing), Math.sin(facing)]
  const centre: Point = [at[0] - sin * BLOCK.offset, at[1] + cos * BLOCK.offset]
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([u, v]): Point => {
    const [x, y] = [(u * BLOCK.depth) / 2, (v * BLOCK.width) / 2]
    return [centre[0] + x * cos - y * sin, centre[1] + x * sin + y * cos]
  })
}
