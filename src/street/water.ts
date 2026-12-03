// A canal down the centreline of the mall that swells into a small lake at the
// middle of the site. Invented: there is no water on the real street.
import { contains, distanceToLine, stations } from './polygon.ts'
import type { Station } from './polygon.ts'
import type { Point, Street } from './types.ts'

export interface Bridge {
  center: Point
  /** radians, direction of the canal it crosses */
  angle: number
  /** metres, bank to bank plus a landing each side */
  span: number
}

export interface Water {
  /** outlines of the water bodies */
  basins: Point[][]
  /** the two edges of each basin, for the stone coping */
  banks: Point[][]
  bridges: Bridge[]
  boats: Boat[]
  /** places to sit on the lake's edge, near the lake boat */
  seats: Seat[]
}

export interface Seat {
  position: Point
  /** radians, the way the sitter faces: out over the water */
  angle: number
}

export type Passenger = 'jensen'

export interface Boat {
  center: Point
  /** radians, the way it points and drifts */
  angle: number
  /** metres it wanders either side of its centre */
  drift: number
  /** who is aboard, standing at the bow */
  passengers?: Passenger[]
}

const STEP = 4 // metres between samples along the axis
const CANAL_HALF = 2.5
// Kept under 10 m so planters can step around the lake without reaching the tree rows.
const LAKE_HALF = 9
const LAKE_REACH = 14 // how far along the canal the swelling extends
const ROAD_CLEARANCE = 9
export const WATER_DEPTH = 0.6
/** Height of the water surface, below the paving (0). */
export const WATER_LEVEL = -0.25
const SEAT_GAP = 1.3 // metres between people sitting together

/** Half the water's width at a point on the axis: the canal, swelling into the lake near the site centre. */
export function halfWidth([x, y]: Point): number {
  return CANAL_HALF + (LAKE_HALF - CANAL_HALF) * Math.exp(-((x * x + y * y) / LAKE_REACH ** 2))
}

/** The item a given fraction of the way through a list. */
const pickAt = <T>(items: T[], fraction: number): T => items[Math.floor(items.length * fraction)]

export function canal(street: Street): Water {
  const roads = street.paths.filter((path) => path.kind === 'road')
  const dry = (p: Point) =>
    street.surfaces.some((s) => contains(s.outline, p)) &&
    !street.buildings.some((b) => contains(b.footprint, p)) &&
    roads.every((road) => distanceToLine(road.line, p) > ROAD_CLEARANCE)

  // Places on the narrow canal where a bridge or a boat could go.
  const berths: Station[] = []
  let widest: Station | undefined
  const water: Water = { basins: [], banks: [], bridges: [], boats: [], seats: [] }
  for (const axis of street.paths.filter((path) => path.kind === 'axis')) {
    let left: Point[] = []
    let right: Point[] = []
    const close = () => {
      if (left.length >= 4) {
        water.basins.push([...left, ...right.toReversed()])
        water.banks.push(left, right)
      }
      left = []
      right = []
    }
    for (const station of stations(axis.line, STEP, STEP / 2)) {
      const { point, along } = station
      const half = halfWidth(point)
      const bank = (side: number): Point => [
        point[0] - along[1] * half * side,
        point[1] + along[0] * half * side,
      ]
      // The canal stops short of roads and anything built, and resumes beyond.
      if (![point, bank(1), bank(-1)].every(dry)) {
        close()
        continue
      }
      left.push(bank(1))
      right.push(bank(-1))
      if (half < CANAL_HALF + 0.3) berths.push(station)
      if (!widest || half > halfWidth(widest.point)) widest = station
    }
    close()
  }

  const heading = ({ along }: Station) => Math.atan2(along[1], along[0])
  if (widest) {
    // On the coping of the left bank, legs over the edge, side by side.
    const { point, along } = widest
    for (const forward of [0, SEAT_GAP]) {
      const at: Point = [point[0] + along[0] * forward, point[1] + along[1] * forward]
      const out = halfWidth(at) + 0.1
      water.seats.push({
        position: [at[0] - along[1] * out, at[1] + along[0] * out],
        angle: heading(widest) - Math.PI / 2,
      })
    }
  }
  // Two bridges, a quarter and three quarters of the way along the canal.
  for (const fraction of berths.length > 1 ? [0.25, 0.75] : []) {
    const berth = pickAt(berths, fraction)
    water.bridges.push({ center: berth.point, angle: heading(berth), span: 2 * CANAL_HALF + 2 })
  }
  // Three boats: one idling on the lake, two working the canal between the bridges.
  if (widest)
    water.boats.push({
      center: widest.point,
      angle: heading(widest) + 0.6,
      drift: 3,
      passengers: ['jensen'],
    })
  for (const fraction of berths.length > 1 ? [0.1, 0.55] : []) {
    const berth = pickAt(berths, fraction)
    water.boats.push({ center: berth.point, angle: heading(berth), drift: 7 })
  }
  return water
}
