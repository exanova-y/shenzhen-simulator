/**
 * Tin shacks on the roofs, where old electronics are stored: which five roofs,
 * where on each and which way the door faces. No three.js.
 */
import { centre, deck } from './zipline.ts'
import { fits, plantRoom, rectangle } from './plotter.ts'
import { surface } from './buildingSections.ts'
import { seeded } from './polygon.ts'
import type { Point, Street } from './types.ts'

/**
 * Metres. Local frame: x along the width, y along the depth, the door in the
 * front wall at −y, z up from the roof. Wide enough for shelves on three walls
 * and a clear aisle; tall enough to walk in under the lintel.
 */
export const SHACK = {
  width: 4.4,
  depth: 3.4,
  /** walls rise to this; the lean-to roof slopes from front to back */
  eaves: 2.7,
  ridge: 3.1,
  door: 1.1,
  lintel: 2.15,
  wall: 0.12,
  /** the boarded floor's top, one step up from the roof */
  floor: 0.12,
}
export const COUNT = 5
const LOWEST = 9 // m; a roof, not a canopy
const SEED = 20261204
const GRID = 1.5 // m between candidate spots on a deck
const APRON = 1.6 // m kept clear in front of the door

export interface Shack {
  /** which building, for the sign */
  building: number
  centre: Point
  /** of the local x axis, from east */
  angle: number
  /** roof level, metres above the street */
  deck: number
}

/** Direction of the deck's longest edge: a shack squared to its roof, not to the compass. */
export function grain(ring: Point[]): number {
  let best = 0
  let angle = 0
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length]
    const length = Math.hypot(q[0] - p[0], q[1] - p[1])
    if (length > best) [best, angle] = [length, Math.atan2(q[1] - p[1], q[0] - p[0])]
  })
  return angle
}

/** The rectangle a shack and the apron before its door take up. */
export function lot({ centre: c, angle }: Shack): Point[] {
  const shift = APRON / 2
  const at: Point = [c[0] + Math.sin(angle) * shift, c[1] - Math.cos(angle) * shift]
  return rectangle(at, angle, SHACK.width, SHACK.depth + APRON)
}

/**
 * Five roofs picked by a fixed seed, and on each a spot where the shack and the
 * space before its door fit clear of the plant room and of `taken` (masts and
 * solar rows). The door faces the middle of the roof, never the drop. `keep`
 * limits where a shack may stand (the torus's cell, so none is cut by a seam).
 */
export function shacks(
  street: Street,
  taken: Point[][],
  keep: (p: Point) => boolean = () => true,
): Shack[] {
  const random = seeded(SEED)
  const order = street.buildings
    .map((b, i) => ({ b, i, key: random() }))
    .filter(({ b }) => b.height >= LOWEST)
    .sort((p, q) => p.key - q.key)
  const found: Shack[] = []
  for (const { b, i } of order) {
    if (found.length >= COUNT) break
    const ring = deck(b)
    const room = plantRoom(b)
    const blocked = room ? [...taken, room] : taken
    const mid = centre(ring)
    const along = grain(ring)
    const xs = ring.map((p) => p[0])
    const ys = ring.map((p) => p[1])
    const spots: Point[] = []
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += GRID)
      for (let y = Math.min(...ys); y <= Math.max(...ys); y += GRID) spots.push([x, y])
    // Shuffled, so shacks land anywhere on a roof rather than always in one corner. Fisher–Yates
    // draws exactly one number per spot; a random sort comparator draws as many as the engine's
    // sort happens to compare, so the same seed gave different roofs in Node and in Chrome.
    for (let k = spots.length - 1; k > 0; k--) {
      const j = Math.floor(random() * (k + 1))
      ;[spots[k], spots[j]] = [spots[j], spots[k]]
    }
    for (const spot of spots) {
      if (!keep(spot)) continue
      // Turn the shack a quarter at a time until its front (−y) faces the roof's middle.
      const toward = Math.atan2(mid[1] - spot[1], mid[0] - spot[0])
      const quarter = Math.round((toward + Math.PI / 2 - along) / (Math.PI / 2))
      const shack = {
        building: i,
        centre: spot,
        angle: along + quarter * (Math.PI / 2),
        deck: surface(b),
      }
      const [w, d] = [SHACK.width, SHACK.depth + APRON]
      const middle = lot(shack)
      const at: Point = [(middle[0][0] + middle[2][0]) / 2, (middle[0][1] + middle[2][1]) / 2]
      if (!fits(ring, at, shack.angle, [w, d], blocked, 0.6)) continue
      found.push(shack)
      break
    }
  }
  return found
}

/** Furniture inside, in the shack's frame: x, y of the centre and its size, from the floor. */
export interface Fitting {
  kind: 'shelf' | 'bench' | 'crate'
  at: Point
  size: [width: number, depth: number, height: number]
}

const INNER = { x: SHACK.width / 2 - SHACK.wall, y: SHACK.depth / 2 - SHACK.wall }
/** Shelves along the back, a bench down the right wall, crates by the left; the aisle from the door stays clear. */
export const FITTINGS: Fitting[] = [
  { kind: 'shelf', at: [0, INNER.y - 0.23], size: [SHACK.width - 0.5, 0.45, 2] },
  { kind: 'bench', at: [INNER.x - 0.32, -0.25], size: [0.62, 2, 0.85] },
  { kind: 'crate', at: [-INNER.x + 0.33, -0.25], size: [0.6, 0.42, 0.36] },
  { kind: 'crate', at: [-INNER.x + 0.33, 0.25], size: [0.6, 0.42, 0.36] },
]
