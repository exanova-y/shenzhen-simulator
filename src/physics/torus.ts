// Periodic boundary conditions: the street as a flat torus. The repeating unit
// is a cell aligned with the mall's axis. Leaving it across one edge enters it
// across the opposite one, and every place is seen again one cell away in each
// direction, as in a molecular-dynamics cell.
import type { Point, Street } from '../street/types.ts'

export interface Cell {
  /** start of the mall's axis, and the direction along it (radians from east) */
  origin: Point
  angle: number
  /** metres along the axis where the cell begins */
  start: number
  /** metres across (centred on the axis) and along the cell */
  period: [across: number, along: number]
}

// The planters repeat every 30 m, the avenue's species every 90 m and the
// paving's crossing blocks every 30 m on a 2.4 m grid; 360 m is a multiple of
// all of them, so the mall runs on across the seam without a break in rhythm.
const ALONG = 360
// Clear of the north edge of the map, where buildings are cut off; the cell
// then ends just short of the mall's south end.
const START = 36

/** The repeating cell for a street: 360 m of its mall, as wide as the map. */
export function cellOf(street: Street): Cell | null {
  const axis = street.paths.find((path) => path.kind === 'axis')
  if (!axis) return null
  const origin = axis.line[0]
  const end = axis.line.at(-1)!
  const angle = Math.atan2(end[1] - origin[1], end[0] - origin[0])
  return { origin, angle, start: START, period: [street.extent.width, ALONG] }
}

/** `value` brought into [−period/2, period/2): the same place on the torus. */
export function wrap(value: number, period: number): number {
  return value - period * Math.floor(value / period + 0.5)
}

/** A street-plane vector (east, north) in the cell's frame: [across, along]. */
function toCell({ angle }: Cell, [x, y]: Point): Point {
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  return [-s * x + c * y, c * x + s * y]
}

/**
 * The shortest street-plane offset (east, north) from one place to another
 * across the torus: the minimum image. Unchanged without a cell.
 */
export function image(cell: Cell | null, offset: Point): Point {
  if (!cell) return offset
  const [across, along] = toCell(cell, offset)
  return fromCell(cell, [wrap(across, cell.period[0]), wrap(along, cell.period[1])])
}

/** A vector [across, along] in the cell's frame, back in the street plane (east, north). */
function fromCell({ angle }: Cell, [across, along]: Point): Point {
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  return [c * along - s * across, s * along + c * across]
}

/**
 * Where a point the walker moved to really is: on a torus the same place inside
 * the cell, otherwise held on the map.
 */
export function confine(
  [x, y]: Point,
  extent: { width: number; length: number },
  cell: Cell | null,
): Point {
  if (!cell) {
    const hold = (v: number, size: number) => Math.max(-size / 2, Math.min(size / 2, v))
    return [hold(x, extent.width), hold(y, extent.length)]
  }
  return fold([x, y], cell)
}

/**
 * The same place inside the cell; unchanged without one. Pedestrians and riders
 * follow routes on the flat map, which run past the cell's ends, and everything
 * past an edge is cut from the drawing: folded in, they cross the seam instead.
 */
export function fold([x, y]: Point, cell: Cell | null): Point {
  if (!cell) return [x, y]
  const [across, along] = toCell(cell, [x - cell.origin[0], y - cell.origin[1]])
  const [width, length] = cell.period
  const middle = cell.start + length / 2
  const [dx, dy] = fromCell(cell, [wrap(across, width), middle + wrap(along - middle, length)])
  return [cell.origin[0] + dx, cell.origin[1] + dy]
}

/**
 * Distance between two points in three.js axes (dx east, dy up, dz south), or
 * between their nearest images on a torus (the minimum-image convention).
 */
export function apart(dx: number, dy: number, dz: number, cell: Cell | null): number {
  if (!cell) return Math.hypot(dx, dy, dz)
  const [across, along] = toCell(cell, [dx, -dz])
  return Math.hypot(wrap(across, cell.period[0]), dy, wrap(along, cell.period[1]))
}

/** -n … n. */
const span = (n: number) => Array.from({ length: 2 * n + 1 }, (_, k) => k - n)

/**
 * Offsets of the cell and its neighbours, the cell first: [east, north] in metres. `columns`
 * copies each way across, `rows` each way along (eight neighbours for one of each).
 */
export function images(cell: Cell, rows = 1, columns = 1): Point[] {
  const offsets: Point[] = [[0, 0]]
  for (const i of span(columns))
    for (const j of span(rows))
      if (i || j) offsets.push(fromCell(cell, [i * cell.period[0], j * cell.period[1]]))
  return offsets
}

/** The same copies as images(), in the same order, counted in cells: [across, along]. */
export function steps(rows = 1, columns = 1): Point[] {
  const found: Point[] = [[0, 0]]
  for (const i of span(columns)) for (const j of span(rows)) if (i || j) found.push([i, j])
  return found
}

/**
 * Seams crossed along the mall between two places a frame apart, both inside
 * the cell: a wrap shows as a jump of a whole length, signed by its direction.
 */
export function seamsAlong(cell: Cell, from: Point, to: Point): number {
  const [, along] = toCell(cell, [to[0] - from[0], to[1] - from[1]])
  return Math.round(along / cell.period[1])
}

/**
 * The cell's four edges as inward half-planes of the street plane: a point p
 * is inside when normal · p + constant ≥ 0 for all four.
 */
export function walls(cell: Cell): { normal: Point; constant: number }[] {
  const [width, length] = cell.period
  const sides: [Point, number][] = [
    [[1, 0], width / 2],
    [[-1, 0], width / 2],
    [[0, 1], -cell.start],
    [[0, -1], cell.start + length],
  ]
  return sides.map(([inward, constant]) => {
    const normal = fromCell(cell, inward)
    // The sides are measured from the axis origin; move them to the street's.
    return { normal, constant: constant - normal[0] * cell.origin[0] - normal[1] * cell.origin[1] }
  })
}

/** True if a street point lies in the cell, at least `margin` metres from its edges. */
export function inside(cell: Cell, [x, y]: Point, margin = 0): boolean {
  return walls(cell).every(
    ({ normal, constant }) => normal[0] * x + normal[1] * y + constant >= margin,
  )
}

/** The cell's four corners in the street plane. */
export function corners(cell: Cell): Point[] {
  const [width, length] = cell.period
  return [
    [-width / 2, cell.start],
    [width / 2, cell.start],
    [width / 2, cell.start + length],
    [-width / 2, cell.start + length],
  ].map((corner) => {
    const [dx, dy] = fromCell(cell, corner as Point)
    return [cell.origin[0] + dx, cell.origin[1] + dy]
  })
}

const FINE = 0.25 // metres: how closely `exit` finds the edge, and how far past it it lands

/**
 * The first point past the cell's edge on a straight walk from `from` along the unit
 * vector `direction`, found within `reach` metres (else the point `reach` away).
 */
export function exit(cell: Cell, from: Point, [dx, dy]: Point, reach: number): Point {
  for (let u = FINE; u < reach; u += FINE) {
    const p: Point = [from[0] + dx * u, from[1] + dy * u]
    if (!inside(cell, p)) return p
  }
  return [from[0] + dx * reach, from[1] + dy * reach]
}

/** Where a street point lies in the cell's own frame: metres [across, along] from the axis start. */
export function locate(cell: Cell, [x, y]: Point): Point {
  return toCell(cell, [x - cell.origin[0], y - cell.origin[1]])
}

/**
 * The cell in force, or null while the street is flat. Read every frame by
 * whatever picks a level of detail or a loudness by distance, so that a plant
 * or voice counts for its nearest image, not for the copy in the cell. Set by Scene.
 */
export const torus: { cell: Cell | null } = { cell: null }
