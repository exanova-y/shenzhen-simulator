/**
 * Ziplines strung from roof to roof: which roofs get one, where the masts
 * stand and how the cable hangs between them. No three.js.
 */
import { massing, surface } from './buildingSections.ts'
import { contains, seeded } from './polygon.ts'
import type { Building, Point, Street } from './types.ts'

export type Anchor = [x: number, y: number, z: number]

/** One cable. It always descends from `high` to `low`, so gravity carries a rider across. */
export interface Span {
  /** the cable's two ends, at the tops of the masts: x east, y north, z up */
  high: Anchor
  low: Anchor
  /** metres the middle hangs below the straight line between the ends */
  sag: number
  /** the roof each mast stands on, high end first: metres above the street */
  decks: [number, number]
}

const SHARE = 0.25 // of the buildings launch a zipline
export const MAST = 3 // m; the cable passes just above raised hands
const INSET = 1.5 // m from the roof's edge to the mast
// Mean fall per metre across. Below 6 % rolling resistance wins; above 60 % it is a drop, not a ride.
const GRADE = { least: 0.06, most: 0.6 }
const RUN = { least: 40, most: 320 } // m between masts
const LOWEST = 12 // m; a landing roof above the trees
// Over a roof that is not its own, a cable clears the plant room (6 m) and a hanging rider.
const CLEAR = { own: 1.2, other: 9 }
const SEED = 20261203

/** Metres across the ground between the masts. */
export function run({ high, low }: Span): number {
  return Math.hypot(low[0] - high[0], low[1] - high[1])
}

/**
 * The cable at fraction t of the way across, from the high end. A parabola:
 * the catenary's shape when the sag is small beside the span, as here (≤ 2 %).
 */
export function hang({ high, low, sag }: Span, t: number): Anchor {
  const at = (i: number) => high[i] + (low[i] - high[i]) * t
  return [at(0), at(1), at(2) - 4 * sag * t * (1 - t)]
}

/** The cable's slope at t: metres risen per metre across, negative all the way down. */
export function grade(span: Span, t: number): number {
  return (span.low[2] - span.high[2] - 4 * span.sag * (1 - 2 * t)) / run(span)
}

export function centre(ring: Point[]): Point {
  const sum = ring.reduce(([sx, sy], [x, y]) => [sx + x, sy + y], [0, 0])
  return [sum[0] / ring.length, sum[1] / ring.length]
}

/** The topmost roof as drawn: a tower's set-back crown, not the footprint. */
export function deck(building: Building): Point[] {
  const walls = massing(building).filter((tier) => tier.part === 'wall')
  return walls.reduce((best, tier) => (tier.top > best.top ? tier : best)).ring
}

/** Where a mast stands: on the deck's edge facing `toward`, a little way in. */
function foot(ring: Point[], toward: Point): Point | null {
  const from = centre(ring)
  const reach = Math.hypot(toward[0] - from[0], toward[1] - from[1])
  const along = (s: number): Point => [
    from[0] + ((toward[0] - from[0]) * s) / reach,
    from[1] + ((toward[1] - from[1]) * s) / reach,
  ]
  let edge = 0
  while (edge < reach && contains(ring, along(edge))) edge += 0.5
  return edge > INSET + 1 ? along(edge - INSET) : null
}

/** True if the cable passes over every roof beneath it with room to spare. */
function clears(span: Span, buildings: Building[], ends: Building[]): boolean {
  const samples = Math.ceil(run(span) / 2)
  for (let i = 1; i < samples; i++) {
    const [x, y, z] = hang(span, i / samples)
    for (const b of buildings) {
      // Its own two buildings are in the way only at their top decks: a tower's
      // shoulders and podium, inside the same footprint, are far below the cable.
      const own = ends.includes(b)
      if (z >= b.height + (own ? CLEAR.own : CLEAR.other)) continue
      if (contains(own ? deck(b) : b.footprint, [x, y])) return false
    }
  }
  return true
}

function string(from: Building, to: Building, keep: (p: Point) => boolean): Span | null {
  if (to.height < LOWEST || to.height >= from.height) return null
  const [a, b] = [deck(from), deck(to)]
  const high = foot(a, centre(b))
  const low = foot(b, centre(a))
  if (!high || !low || !keep(high) || !keep(low)) return null
  const across = Math.hypot(low[0] - high[0], low[1] - high[1])
  const drop = from.height - to.height
  if (across < RUN.least || across > RUN.most) return null
  if (drop < GRADE.least * across || drop > GRADE.most * across) return null
  return {
    high: [...high, surface(from) + MAST],
    low: [...low, surface(to) + MAST],
    // Shallow enough that the far end still falls at half the mean grade: no rider stalls short.
    sag: Math.min(0.02 * across, drop / 8),
    decks: [surface(from), surface(to)],
  }
}

/**
 * One building in four, picked by a fixed seed, strings a cable to a lower roof
 * it can reach over the roofs between. A roof launches one cable at most, but
 * may receive several, each at the edge facing where it came from. `keep` limits
 * where a mast may stand (the torus's cell, so no cable crosses a seam).
 */
export function ropeways(street: Street, keep: (p: Point) => boolean = () => true): Span[] {
  const random = seeded(SEED)
  const shuffled = () =>
    street.buildings
      .map((b) => ({ b, key: random() }))
      .sort((p, q) => p.key - q.key)
      .map(({ b }) => b)
  const wanted = Math.ceil(street.buildings.length * SHARE)
  const spans: Span[] = []
  for (const from of shuffled()) {
    if (spans.length >= wanted) break
    for (const to of shuffled()) {
      if (to === from) continue
      const span = string(from, to, keep)
      if (!span || !clears(span, street.buildings, [from, to])) continue
      spans.push(span)
      break
    }
  }
  return spans
}
