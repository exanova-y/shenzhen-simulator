// Closes the buildings the torus's seams would cut open. The per-fragment cut at each
// seam (scene/curvature.ts) leaves a straddling building with no wall on that side, so
// every building reaching past the cell's edges is cut back here instead, to the same
// inset from each edge, and extruded with a wall where it was cut. Across a seam two
// such walls face each other over a lane twice the inset wide, the same from either side.
import { cellOf, walls, type Cell } from '../physics/torus.ts'
import { signedArea } from './polygon.ts'
import type { Point, Street } from './types.ts'

/** Metres a cut building stands back from a seam: a 6 m lane between the two sides. */
export const INSET = 3
// A remnant smaller than this is a sliver, not a building, and is left out.
const LEAST_AREA = 20 // m²

type Plane = { normal: Point; constant: number }

/** The part of `ring` on the inner side of `plane` (Sutherland–Hodgman, one edge). */
function clipTo(ring: Point[], { normal, constant }: Plane): Point[] {
  const side = ([x, y]: Point) => normal[0] * x + normal[1] * y + constant
  const out: Point[] = []
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]
    const [sa, sb] = [side(a), side(b)]
    if (sa >= 0) out.push(a)
    if (sa >= 0 !== sb >= 0) {
      const t = sa / (sa - sb)
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
  })
  return out
}

/**
 * The street with every building that reaches within INSET of the cell's edges cut
 * back to that line. Buildings wholly outside the cell are kept as they are: the torus
 * never draws them, and the flat map still shows them.
 */
export function enclose(street: Street, cell: Cell | null = cellOf(street)): Street {
  if (!cell) return street
  const planes = walls(cell).map((w) => ({ ...w, constant: w.constant - INSET }))
  const outside = (p: Point) =>
    walls(cell).some((w) => w.normal[0] * p[0] + w.normal[1] * p[1] + w.constant < 0)
  const buildings = street.buildings.flatMap((building) => {
    if (building.footprint.every(outside)) return [building]
    const footprint = planes.reduce(clipTo, building.footprint)
    if (
      footprint.length === building.footprint.length &&
      footprint.every((p, i) => p === building.footprint[i])
    )
      return [building]
    return footprint.length >= 3 && Math.abs(signedArea(footprint)) >= LEAST_AREA
      ? [{ ...building, footprint }]
      : []
  })
  return { ...street, buildings }
}
