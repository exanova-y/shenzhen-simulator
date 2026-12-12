// The open water between the flooded street's two promenades (ink-v2): round floating
// gardens, and giant lotus flowers big enough to sit in. Placed once, the same on every
// load; the walkways, the trees, the canal's boats and the buildings are kept clear.
// No three.js.
import { inside, type Cell } from '../physics/torus.ts'
import type { Plank } from './boardwalk.ts'
import { contains, distanceToLine, seeded } from './polygon.ts'
import type { Point, Street } from './types.ts'

/** A round floating thing: where it is, and how far it reaches, metres. */
export interface Disc {
  center: Point
  radius: number
}

export interface Lagoon {
  /** rafts of soil planted with shrubs, which the walker can climb onto */
  gardens: Disc[]
  /** giant lotus: a flower to sit in (E), on a pad wider than itself */
  lotuses: Disc[]
}

// Metres across the mall of the rows the gardens and lotus keep to: between the old canal
// and the promenades.
const ROWS = [-16, -9, 9, 16]
const SPACING = 24 // metres along a row between one and the next
const GARDEN = [3, 5.5] // radius, metres
export const LOTUS_RADIUS = 1.7 // metres: the flower's reach; its pad reaches further
const LOTUS_SHARE = 0.35
const CLEAR = 1.2 // metres kept between a disc and anything else

const edges = (ring: Point[]) => [...ring, ring[0]]

/**
 * Discs on the open water: every so far along each row, nudged a little at
 * random, and kept only where nothing else stands. `occupied` are points
 * (tree trunks, the vendors' boat) to keep a disc's width away from.
 */
export function lagoon(
  street: Street,
  planks: Plank[],
  basins: Point[][],
  cell: Cell,
  occupied: Point[],
): Lagoon {
  const random = seeded(77)
  const found: Lagoon = { gardens: [], lotuses: [] }
  const placed: Disc[] = []
  const along: Point = [Math.cos(cell.angle), Math.sin(cell.angle)]
  const across: Point = [-along[1], along[0]]
  const fits = ({ center, radius }: Disc) => {
    const reach = radius + CLEAR
    if (!inside(cell, center, reach)) return false
    const near = (ring: Point[]) =>
      contains(ring, center) || distanceToLine(edges(ring), center) < reach
    if (street.buildings.some((b) => near(b.footprint))) return false
    if (basins.some(near) || planks.some((p) => near(p.ring))) return false
    if (occupied.some((p) => Math.hypot(p[0] - center[0], p[1] - center[1]) < reach)) return false
    return placed.every(
      (d) => Math.hypot(d.center[0] - center[0], d.center[1] - center[1]) > d.radius + reach,
    )
  }
  for (const row of ROWS) {
    for (let u = cell.start + SPACING / 2; u < cell.start + cell.period[1]; u += SPACING) {
      const lotus = random() < LOTUS_SHARE
      const radius = lotus ? LOTUS_RADIUS * 1.5 : GARDEN[0] + random() * (GARDEN[1] - GARDEN[0])
      const [du, dv] = [(random() - 0.5) * SPACING * 0.4, (random() - 0.5) * 3]
      const [a, b] = [row + dv, u + du]
      const center: Point = [
        cell.origin[0] + along[0] * b + across[0] * a,
        cell.origin[1] + along[1] * b + across[1] * a,
      ]
      const disc = { center, radius }
      if (!fits(disc)) continue
      placed.push(disc)
      if (lotus) found.lotuses.push({ center, radius: LOTUS_RADIUS })
      else found.gardens.push(disc)
    }
  }
  return found
}

/** A disc's outline as a ring of `sides` points, for collision. */
export function rim({ center, radius }: Disc, sides = 16): Point[] {
  return Array.from({ length: sides }, (_, i): Point => {
    const a = (i / sides) * Math.PI * 2
    return [center[0] + radius * Math.cos(a), center[1] + radius * Math.sin(a)]
  })
}

/** The walking surface of a garden's raft, metres: a hand above the water (−0.25). */
export const RAFT_TOP = -0.1

/** The top of a giant lotus's seed-pod seat, metres: where whoever sits in it sits. */
export const SEAT_TOP = 0.2
