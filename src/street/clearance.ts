// A spatial index of keep-clear shapes over the slab: how far a point stands from the
// nearest obstacle. Placers (aquaticFlora.ts) ask it thousands of times, and testing
// every footprint and walkway on the 500 m slab for each ask would be far too slow.
import { contains } from './polygon.ts'
import type { Point } from './types.ts'

interface Segment {
  a: Point
  b: Point
  margin: number
}

interface Solid {
  ring: Point[]
  min: Point
  max: Point
}

interface Disc {
  center: Point
  radius: number
}

const OFFSET = 1 << 15 // cell indices may be negative; shifted so one key packs both

function distance([px, py]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const [dx, dy] = [bx - ax, by - ay]
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(px - ax - t * dx, py - ay - t * dy)
}

/**
 * Obstacles binned in square cells `reach` metres wide. `room` looks only in the
 * 3 × 3 cells round the point, so it is exact while the answer (plus the margin
 * asked for) is under `reach`; beyond that it only promises "at least that far".
 */
export class Clearance {
  private segments = new Map<number, Segment[]>()
  private discs = new Map<number, Disc[]>()
  private solids = new Map<number, Solid[]>()

  readonly reach: number

  constructor(reach = 4) {
    this.reach = reach
  }

  private cell(v: number): number {
    return Math.floor(v / this.reach) + OFFSET
  }

  private bin<T>(bins: Map<number, T[]>, min: Point, max: Point, item: T) {
    for (let i = this.cell(min[0]); i <= this.cell(max[0]); i++)
      for (let j = this.cell(min[1]); j <= this.cell(max[1]); j++) {
        const key = i * 2 * OFFSET + j
        const list = bins.get(key)
        if (list) list.push(item)
        else bins.set(key, [item])
      }
  }

  /** A polygon nothing may stand in, nor within `margin` metres of its edge. */
  ring(ring: Point[], margin: number) {
    const xs = ring.map((p) => p[0])
    const ys = ring.map((p) => p[1])
    const min: Point = [Math.min(...xs), Math.min(...ys)]
    const max: Point = [Math.max(...xs), Math.max(...ys)]
    this.bin(this.solids, min, max, { ring, min, max })
    for (let i = 0; i < ring.length; i++) {
      const [a, b] = [ring[i], ring[(i + 1) % ring.length]]
      const lo: Point = [Math.min(a[0], b[0]), Math.min(a[1], b[1])]
      const hi: Point = [Math.max(a[0], b[0]), Math.max(a[1], b[1])]
      this.bin(this.segments, lo, hi, { a, b, margin })
    }
  }

  /** A round keep-clear: a tree's trunk, a footbridge's landing, a pad already afloat. */
  disc(center: Point, radius: number) {
    const min: Point = [center[0] - radius, center[1] - radius]
    const max: Point = [center[0] + radius, center[1] + radius]
    this.bin(this.discs, min, max, { center, radius })
  }

  /** Metres from `p` to the nearest keep-clear edge: 0 inside one, `reach` if none is near. */
  room(p: Point): number {
    const [ci, cj] = [this.cell(p[0]), this.cell(p[1])]
    const home = this.solids.get(ci * 2 * OFFSET + cj)
    const within = ({ min, max }: Solid) =>
      p[0] >= min[0] && p[0] <= max[0] && p[1] >= min[1] && p[1] <= max[1]
    if (home?.some((solid) => within(solid) && contains(solid.ring, p))) return 0
    let best = this.reach
    for (let i = ci - 1; i <= ci + 1; i++)
      for (let j = cj - 1; j <= cj + 1; j++) {
        const key = i * 2 * OFFSET + j
        for (const { a, b, margin } of this.segments.get(key) ?? [])
          best = Math.min(best, distance(p, a, b) - margin)
        for (const { center, radius } of this.discs.get(key) ?? [])
          best = Math.min(best, Math.hypot(p[0] - center[0], p[1] - center[1]) - radius)
      }
    return Math.max(0, best)
  }
}
