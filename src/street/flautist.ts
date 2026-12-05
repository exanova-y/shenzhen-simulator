// The flautist: where the old man sits with his dizi.
import type { Point } from './types.ts'

export interface Pitch {
  /** street metres, x east, y north */
  at: Point
  /** rad from east, counter-clockwise: the way he faces */
  facing: number
}

/**
 * Picked by probing the real street (in the browser, where the store leases load): open
 * paving on the mall's west side, 37 m from the walk's start, with his back to an orchid
 * tree 3.8 m behind him. The nearest store speaker is 39 m off, beyond the 30 m at which
 * their songs fade out, so nothing drowns him; his things stay 2 m clear of every walking
 * lane. He faces north, up the mall.
 */
export const FLAUTIST: Pitch = { at: [-14, 28.5], facing: Math.PI / 2 }

// Metres in his own frame (x the way he faces): the carton he sits on and the mug and
// code stand set out in front of him, as one block the walker goes round.
const SPREAD = { back: 0.45, front: 1.2, side: 0.6 }

/** Ground outline of him and his things. */
export function footprint({ at, facing }: Pitch): Point[] {
  const [cos, sin] = [Math.cos(facing), Math.sin(facing)]
  const { back, front, side } = SPREAD
  return [
    [-back, -side],
    [front, -side],
    [front, side],
    [-back, side],
  ].map(([x, y]): Point => [at[0] + x * cos - y * sin, at[1] + x * sin + y * cos])
}
