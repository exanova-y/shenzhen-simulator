// Finds the building walls that face pedestrian paving and divides them into shop bays.
import { contains, signedArea } from './polygon.ts'
import type { Building, Point, Street, Surface } from './types.ts'

export interface Bay {
  /** midpoint of the bay on the wall line */
  center: Point
  /** unit vector along the wall, pointing right when the shop is seen from outside */
  along: Point
  /** unit vector out of the building */
  normal: Point
  /** metres */
  width: number
  /** the building whose wall this is */
  building: Building
  /** the paving the bay opens onto */
  surface: Surface
}

const BAY_WIDTH = 8
const MIN_WALL = 5
// OSM footprints are often set back from the paving outline, so probe twice.
const PROBES = [3, 9]

export function frontage(street: Street): Bay[] {
  const paving = (p: Point) => street.surfaces.find((s) => contains(s.outline, p))
  const built = (p: Point) => street.buildings.some((b) => contains(b.footprint, p))
  const bays: Bay[] = []

  for (const building of street.buildings) {
    const { footprint } = building
    const outward = signedArea(footprint) > 0 ? 1 : -1
    for (let i = 0; i < footprint.length; i++) {
      const [ax, ay] = footprint[i]
      const [bx, by] = footprint[(i + 1) % footprint.length]
      const length = Math.hypot(bx - ax, by - ay)
      if (length < MIN_WALL) continue
      const dx = (bx - ax) / length
      const dy = (by - ay) / length
      const normal: Point = [dy * outward, -dx * outward]
      const mid: Point = [(ax + bx) / 2, (ay + by) / 2]
      let surface: Surface | undefined
      for (const reach of PROBES) {
        const probe: Point = [mid[0] + normal[0] * reach, mid[1] + normal[1] * reach]
        surface = built(probe) ? undefined : paving(probe)
        if (surface) break
      }
      if (!surface) continue

      const count = Math.max(1, Math.round(length / BAY_WIDTH))
      const width = length / count
      for (let k = 0; k < count; k++) {
        const t = (k + 0.5) * width
        bays.push({
          center: [ax + dx * t, ay + dy * t],
          along: [-normal[1], normal[0]],
          normal,
          width,
          building,
          surface,
        })
      }
    }
  }
  return bays
}
