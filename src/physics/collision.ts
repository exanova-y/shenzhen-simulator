/**
 * Collision of a walker (an upright cylinder) with the relief: what it stands on,
 * what stops it, and how it slides along walls. No three.js.
 */
import { contains } from '../street/polygon.ts'
import type { Point } from '../street/types.ts'
import { WATER_LEVEL } from '../street/water.ts'
import type { Material, Solid } from './relief.ts'

// Highest rise climbed without jumping: a kerb or bridge deck, not a planter (0.5 m).
export const STEP = 0.35
const RADIUS = 0.3 // metres; shoulder half-width
const STATURE = 1.85 // metres, feet to crown of the head: what an overhang must clear
// How far past the shoulders a hand reaches round a trunk.
const REACH = 0.25
// Longest stride tested at once. Thinner than a rail (0.12 m) plus the body
// samples' spacing, so a sprint cannot tunnel through one between frames.
const SUBSTEP = 0.1
const CELL = 8 // metres per grid cell

/** Solids bucketed by grid cell, so each test touches only the few nearby. */
export class Relief {
  private cells = new Map<number, Solid[]>()

  constructor(solids: Solid[]) {
    for (const s of solids) {
      const [x0, y0, x1, y1] = s.box
      for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) {
        for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) {
          const key = Relief.key(i, j)
          const bucket = this.cells.get(key)
          if (bucket) bucket.push(s)
          else this.cells.set(key, [s])
        }
      }
    }
  }

  // Cells fit in ±32 k, far beyond the 500 m slab, so one number keys them.
  private static key(i: number, j: number): number {
    return (i + 32768) * 65536 + (j + 32768)
  }

  /** Solids whose outline contains the point. */
  at([x, y]: Point): Solid[] {
    const bucket = this.cells.get(Relief.key(Math.floor(x / CELL), Math.floor(y / CELL))) ?? []
    return bucket.filter(
      (s) =>
        x >= s.box[0] &&
        y >= s.box[1] &&
        x <= s.box[2] &&
        y <= s.box[3] &&
        contains(s.ring, [x, y]),
    )
  }

  /** Solids whose bounds meet the box minX, minY, maxX, maxY, each once. */
  around(x0: number, y0: number, x1: number, y1: number): Solid[] {
    const found = new Set<Solid>()
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) {
      for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) {
        for (const s of this.cells.get(Relief.key(i, j)) ?? []) {
          if (s.box[0] <= x1 && s.box[2] >= x0 && s.box[1] <= y1 && s.box[3] >= y0) found.add(s)
        }
      }
    }
    return [...found]
  }

  /** Street level at a point: the paving, or the bed of the canal. */
  private ground(solids: Solid[]): number {
    return solids.some((s) => s.kind === 'pit') ? Math.min(...solids.map((s) => s.top)) : 0
  }

  /** The surface feet at `feet` come to rest on: the highest one within a step above them. */
  floor(p: Point, feet: number): number {
    const solids = this.at(p)
    let floor = this.ground(solids)
    for (const s of solids) {
      if (s.kind === 'mass' && s.top <= feet + STEP) floor = Math.max(floor, s.top)
    }
    return floor
  }

  /** What the feet stand on at a floor: the top that height belongs to, the paving, or asphalt. */
  material(p: Point, floor: number): Material {
    let found: Material = 'asphalt'
    for (const s of this.at(p)) {
      if (s.kind === 'mass' && Math.abs(s.top - floor) < 1e-6) return s.material ?? 'stone'
      if (s.kind === 'skin' && floor === 0) found = s.material ?? 'stone'
    }
    return found
  }

  /** True if feet at this height are below the water surface: over the canal, not on a bridge. */
  wet(p: Point, feet: number): boolean {
    return feet < WATER_LEVEL && this.at(p).some((s) => s.kind === 'pit')
  }

  /** True if anything at this point rises more than a step above the feet. */
  private wall(p: Point, feet: number): boolean {
    const solids = this.at(p)
    if (this.ground(solids) > feet + STEP) return true
    // An overhang (a crown) is a wall only where it meets the body, not above the head.
    return solids.some(
      (s) => s.kind === 'mass' && s.top > feet + STEP && (s.bottom ?? -Infinity) < feet + STATURE,
    )
  }

  /** The centre of a climbable trunk within arm's reach that still rises above the feet, if any. */
  grip([x, y]: Point, feet: number): Point | null {
    const r = RADIUS + REACH
    for (const s of this.around(x - r, y - r, x + r, y + r)) {
      if (!s.climbable || s.top <= feet + STEP) continue
      const centre: Point = [(s.box[0] + s.box[2]) / 2, (s.box[1] + s.box[3]) / 2]
      const radius = (s.box[2] - s.box[0]) / 2
      if (Math.hypot(centre[0] - x, centre[1] - y) <= radius + r) return centre
    }
    return null
  }

  /** How many of the body's nine probes (centre and eight round the rim) are inside a wall. */
  overlap([x, y]: Point, feet: number): number {
    let count = Number(this.wall([x, y], feet))
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      count += Number(this.wall([x + RADIUS * Math.cos(a), y + RADIUS * Math.sin(a)], feet))
    }
    return count
  }

  blocked(p: Point, feet: number): boolean {
    return this.overlap(p, feet) > 0
  }

  /**
   * Move by (dx, dy), sliding along whatever blocks the way: a blocked stride is
   * retried along each axis alone, so walking into a wall at an angle grazes it.
   * A stride is allowed if it does not deepen the overlap. Normally that means
   * none, but a walker who fell in beside a bank and still brushes it can step
   * away or along it, never further in.
   */
  slide(from: Point, dx: number, dy: number, feet: number): Point {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / SUBSTEP))
    let [x, y] = from
    let depth = this.overlap(from, feet)
    const fits = (p: Point) => {
      const next = this.overlap(p, feet)
      if (next > depth) return false
      depth = next
      return true
    }
    for (let k = 0; k < steps; k++) {
      const sx = dx / steps
      const sy = dy / steps
      if (fits([x + sx, y + sy])) {
        x += sx
        y += sy
      } else if (sx !== 0 && fits([x + sx, y])) x += sx
      else if (sy !== 0 && fits([x, y + sy])) y += sy
    }
    return [x, y]
  }
}
