// The flooded street's bamboo walkways (ink-v2): one deck laid along every lane the
// crowd walks and the mopeds ride, rising and falling by flights of steps, as on the
// stilt walkways of a Thai water village. No three.js.
import { locate, type Cell } from '../physics/torus.ts'
import { levels, RISE, TREAD } from './boardwalkLevels.ts'
import type { Point } from './types.ts'
import { WATER_DEPTH } from './water.ts'

/** One level piece of walkway, or one step of a flight: a strip along its lane. */
export interface Plank {
  /** the strip's two edges, sampled at the same places along the lane */
  left: Point[]
  right: Point[]
  /** metres along the cell at each sample, for laying the culms across it */
  along: number[]
  /** height of its walking surface above the street, metres */
  top: number
  /** its outline: left edge, then the right edge back */
  ring: Point[]
}

// Metres: the walkway is the whole street for the crowd and the mopeds, so several pass abreast.
export const WIDTH = 2.4
const LANE_SPACING = 2.5 // metres: the closest two lanes run (crowd.ts)

/** A lane as metres along the cell at each point, and the way to and from that. */
function measure(line: Point[], cell: Cell) {
  const u = line.map((p) => locate(cell, p)[1])
  // Lanes run with the mall, so u only ever grows or only shrinks along one.
  const at = (v: number): [Point, Point] => {
    let i = 1
    const rising = u.at(-1)! >= u[0]
    while (i < line.length - 1 && (rising ? u[i] < v : u[i] > v)) i++
    const [a, b] = [line[i - 1], line[i]]
    const t = (v - u[i - 1]) / (u[i] - u[i - 1] || 1)
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const way = rising ? 1 : -1
    const dir: Point = [((b[0] - a[0]) / length) * way, ((b[1] - a[1]) / length) * way]
    return [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], dir]
  }
  return { u, at, lo: Math.min(u[0], u.at(-1)!), hi: Math.max(u[0], u.at(-1)!) }
}

/** The strip of a lane between `from` and `to` metres along the cell, `top` high. */
function strip(lane: ReturnType<typeof measure>, from: number, to: number, top: number): Plank {
  // Its ends, and every corner of the lane between them, so the strip follows each bend.
  const stops = [from, ...lane.u.filter((v) => v > from && v < to).sort((a, b) => a - b), to]
  const plank: Plank = { left: [], right: [], along: stops, top, ring: [] }
  for (const v of stops) {
    const [[x, y], [dx, dy]] = lane.at(v)
    plank.left.push([x - (dy * WIDTH) / 2, y + (dx * WIDTH) / 2])
    plank.right.push([x + (dy * WIDTH) / 2, y - (dx * WIDTH) / 2])
  }
  plank.ring = [...plank.left, ...plank.right.toReversed()]
  return plank
}

/** Steps on past one end of a lane, down from its deck into the water, where `free` allows. */
function landing(lane: ReturnType<typeof measure>, end: number, way: number, top: number) {
  const steps = Math.ceil((top + WATER_DEPTH) / RISE)
  return Array.from({ length: steps - 1 }, (_, k) => {
    const [near, far] = [end + way * k * TREAD, end + way * (k + 1) * TREAD]
    const height = top - ((k + 1) * (top + WATER_DEPTH)) / steps
    return strip(lane, Math.min(near, far), Math.max(near, far), height)
  })
}

// Metres across the mall beyond which a lane runs along the shopfronts (the promenades at 23 m).
const SHOREFRONT = 21.5

/**
 * The lanes the flooded street keeps: one promenade along the shopfronts on
 * either side, leaving the water between them open for gardens and lotus.
 */
export function shorefronts(lanes: Point[][], cell: Cell): Point[][] {
  return lanes.filter((line) => {
    const offsets = line.map((p) => Math.abs(locate(cell, p)[0])).sort((a, b) => a - b)
    return offsets[Math.floor(offsets.length / 2)] > SHOREFRONT
  })
}

/**
 * Every walkway of the flooded street. Each lane is decked where it runs, and
 * again one cell length ahead and behind, kept to the cell: on the torus a
 * walker past the cell's end is folded back into it, and must find a deck
 * there. Heights depend only on the lane's place across the mall and how far
 * along the cell (boardwalkLevels.ts), so the copies agree with what they
 * overlap. Where nothing stands in the way (`free`), steps run on past a lane's
 * ends down into the water, so a wader can climb out: a jump reaches 0.9 m,
 * and the bed is 0.6 m down.
 */
export function boardwalks(
  lanes: Point[][],
  cell: Cell,
  free: (p: Point) => boolean = () => true,
): Plank[] {
  const [, period] = cell.period
  const dir: Point = [Math.cos(cell.angle), Math.sin(cell.angle)]
  const planks: Plank[] = []
  for (const line of lanes) {
    const native = measure(line, cell)
    // Which lane this is: its usual place across the mall (a median, so steering round a
    // planter does not move it), in steps finer than the lanes' 2.5 m spacing.
    const offsets = line.map((p) => locate(cell, p)[0]).sort((a, b) => a - b)
    const across = Math.round(offsets[Math.floor(offsets.length / 2)] / LANE_SPACING)
    const deck = (lane: typeof native, from: number, to: number) =>
      levels(across, period, from, to).map((l) => strip(lane, l.from, l.to, l.top))
    planks.push(...deck(native, native.lo, native.hi))
    for (const shift of [-1, 1]) {
      const moved = line.map(([x, y]): Point => [
        x + dir[0] * shift * period,
        y + dir[1] * shift * period,
      ])
      const copy = measure(moved, cell)
      const from = Math.max(copy.lo, cell.start)
      const to = Math.min(copy.hi, cell.start + period)
      if (to > from) planks.push(...deck(copy, from, to))
    }
    for (const [end, way] of [
      [native.lo, -1],
      [native.hi, 1],
    ]) {
      const top = levels(across, period, end - 1e-3, end + 1e-3)[0]?.top ?? 0
      const flight = landing(native, end, way, top)
      if (flight.every((step) => step.ring.every(free))) planks.push(...flight)
    }
  }
  return planks
}
