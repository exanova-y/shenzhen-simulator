// The flooded street's waterways as the boats sail them (physics/cruise.ts): centrelines only.
// No three.js.
import type { Channel } from '../physics/cruise.ts'
import type { Cell } from '../physics/torus.ts'
import type { Point } from './types.ts'

/**
 * A line along the mall `offset` metres across from its axis, one whole cell long and periodic,
 * so a boat sailing it crosses the seam into the next copy and runs on for ever.
 */
export function lane(cell: Cell, offset = 0): Channel {
  const along: Point = [Math.cos(cell.angle), Math.sin(cell.angle)]
  const across: Point = [-along[1], along[0]]
  const at = (u: number): Point => [
    cell.origin[0] + along[0] * u + across[0] * offset,
    cell.origin[1] + along[1] * u + across[1] * offset,
  ]
  return { line: [at(cell.start), at(cell.start + cell.period[1])], periodic: true }
}

/** The main channel: down the old canal's centreline, the mall's axis. */
export const mainChannel = (cell: Cell) => lane(cell, 0)

/**
 * Metres across the axis of the two lanes the shops' stall boats keep to, either side of the
 * vendors' sampans in the middle: each keeps to its right, so the lane at −across runs with the
 * mall's axis and the one at +across against it. Inside the floating gardens, which keep 3.7 m
 * clear of the axis (street/lagoon.ts), with a stall's 0.9 m beam.
 */
export const STALL_LANES = 2.9

/**
 * Every channel: the main one, then the side waterways, each a centreline drawn from its mouth
 * on the main channel (or another side channel) out to its dead end. The waterways are being
 * redesigned (street/lagoon.ts and its neighbours); until they say where the side channels run,
 * `sides` is empty and the boats keep to the main channel.
 */
export function channels(cell: Cell, sides: Point[][] = []): Channel[] {
  return [mainChannel(cell), ...sides.map((line) => ({ line }))]
}
