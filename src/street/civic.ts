// The civic loudspeaker post on the lake shore: where it stands and what its sign says.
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

/**
 * The sign: two stock civic slogans, each over its English. 文明 ("civilised")
 * leads nearly every such board in China; 平安你我他 is "safety for you, me and
 * them". Beneath, a family holding hands, the usual picture on these boards.
 */
export const SIGN: { zh: string; en: string }[] = [
  { zh: '文明华强北', en: 'Civilised Huaqiangbei' },
  { zh: '平安你我他', en: 'Safety for you, me and everyone' },
]

// Metres, in the post's own frame (x along `facing`, y across): board, legs and the
// loudspeaker pole beside them, as one block the walker cannot pass through.
const BLOCK = { depth: 0.4, width: 2.1, offset: 0.25 }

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
