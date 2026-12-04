// A canal down the centreline of the mall that swells into a small lake at the
// middle of the site. Invented: there is no water on the real street.
import { cellOf, exit, inside } from '../physics/torus.ts'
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
// A boat's plan: metres from its centre to bow or stern, and to either side (Sampan.tsx).
const HULL = { half: 2.3, beam: 0.65 }
// Metres; a berth with less room either side than this (or than the boat would use) is passed over.
const LEAST_DRIFT = 4
const DRIFT_STEP = 0.25 // metres

/** Half the water's width at a point on the axis: the canal, swelling into the lake near the site centre. */
export function halfWidth([x, y]: Point): number {
  return CANAL_HALF + (LAKE_HALF - CANAL_HALF) * Math.exp(-((x * x + y * y) / LAKE_REACH ** 2))
}

/**
 * How far, up to `drift`, a boat at `center` pointing along `angle` may wander
 * either way with every corner of its hull on one basin's water and where
 * `keep` allows. A boat that left its basin would sail over the paving into
 * the next one, and one past the torus's cell would be cut in two by the seam.
 */
function room(basins: Point[][], center: Point, angle: number, drift: number, keep: Keep): number {
  const home = basins.find((basin) => contains(basin, center))
  if (!home) return 0
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  const afloat = (d: number) =>
    [-1, 1].every((end) =>
      [-1, 1].every((side) => {
        const forward = d + end * HULL.half
        const across = side * HULL.beam
        const p: Point = [
          center[0] + c * forward - s * across,
          center[1] + s * forward + c * across,
        ]
        return contains(home, p) && keep(p)
      }),
    )
  if (!afloat(0)) return 0
  let reach = 0
  while (reach + DRIFT_STEP <= drift && afloat(reach + DRIFT_STEP) && afloat(-reach - DRIFT_STEP))
    reach += DRIFT_STEP
  return reach
}

type Keep = (p: Point) => boolean

/** The item a given fraction of the way through a list. */
const pickAt = <T>(items: T[], fraction: number): T => items[Math.floor(items.length * fraction)]

/** `keep` limits where the boats go (the torus's cell, so none is cut by a seam). */
export function canal(street: Street, keep: Keep = () => true): Water {
  const roads = street.paths.filter((path) => path.kind === 'road')
  const dry = (p: Point) =>
    street.surfaces.some((s) => contains(s.outline, p)) &&
    !street.buildings.some((b) => contains(b.footprint, p)) &&
    roads.every((road) => distanceToLine(road.line, p) > ROAD_CLEARANCE)

  // Places on the narrow canal where a bridge or a boat could go.
  const berths: Station[] = []
  let widest: Station | undefined
  const water: Water = { basins: [], banks: [], bridges: [], boats: [], seats: [] }
  // The torus's cell, whose edges are seams that cut the street.
  const cell = cellOf(street)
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
    let last: Station | null = null
    for (const station of stations(axis.line, STEP, STEP / 2)) {
      const { point, along } = station
      const half = halfWidth(point)
      const bank = (side: number, at = point): Point => [
        at[0] - along[1] * half * side,
        at[1] + along[0] * half * side,
      ]
      // The canal stops short of roads and anything built, and resumes beyond.
      if (![point, bank(1), bank(-1)].every(dry)) {
        // Where it stops just past a seam, it is carried on to the seam itself, so the
        // water meets the water across it instead of ending a step short.
        if (cell && last && left.length > 0 && !inside(cell, point)) {
          const edge = exit(cell, last.point, along, STEP)
          left.push(bank(1, edge))
          right.push(bank(-1, edge))
        }
        close()
        last = null
        continue
      }
      last = station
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
    for (const forward of [0, SEAT_GAP, 2 * SEAT_GAP]) {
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
  // Each takes the berth nearest the one planned where its hull has room to move.
  const moor = (candidates: Station[], first: number, turn: number, drift: number) => {
    const order = candidates
      .map((station, i) => ({ station, i }))
      .sort((p, q) => Math.abs(p.i - first) - Math.abs(q.i - first))
    for (const { station } of order) {
      const angle = heading(station) + turn
      const reach = room(water.basins, station.point, angle, drift, keep)
      if (reach >= Math.min(LEAST_DRIFT, drift))
        return { center: station.point, angle, drift: reach }
    }
    return null
  }
  const lake = widest && moor([widest], 0, 0.6, 3)
  if (lake) water.boats.push({ ...lake, passengers: ['jensen'] })
  for (const fraction of berths.length > 1 ? [0.1, 0.55] : []) {
    const boat = moor(berths, Math.floor(berths.length * fraction), 0, 7)
    if (boat) water.boats.push(boat)
  }
  return water
}
