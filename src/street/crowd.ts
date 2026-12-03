// Thirty pedestrians and the stretches of the mall each one paces.
import { look, MIX } from './looks.ts'
import type { Look } from './looks.ts'
import { contains, distanceToLine, seeded, stations } from './polygon.ts'
import type { Point, Street } from './types.ts'
import { canal, halfWidth } from './water.ts'

export interface Walker {
  look: Look
  /** walked end to end and back again */
  route: Point[]
  /** metres per second */
  speed: number
  /** metres along the route at time zero */
  start: number
}

const STEP = 6 // metres between route points
// Metres from the axis: the towpath beside the canal, the walks between the
// planters and the tree rows, then the promenades along the shopfronts.
const LANES = [3.5, 11.5, 14, 20, 23]
const ROAD_CLEARANCE = 9
const WATCHFUL_ONE_IN = 5

function routes(street: Street): Point[][] {
  const roads = street.paths.filter((path) => path.kind === 'road')
  const { basins } = canal(street)
  const open = (p: Point) =>
    street.surfaces.some((s) => contains(s.outline, p)) &&
    !street.buildings.some((b) => contains(b.footprint, p)) &&
    !basins.some((basin) => contains(basin, p)) &&
    roads.every((road) => distanceToLine(road.line, p) > ROAD_CLEARANCE)

  const found: Point[][] = []
  for (const axis of street.paths.filter((path) => path.kind === 'axis')) {
    for (const lane of LANES.flatMap((offset) => [offset, -offset])) {
      let run: Point[] = []
      const close = () => {
        if (run.length >= 5) found.push(run)
        run = []
      }
      for (const { point, along } of stations(axis.line, STEP, STEP / 2)) {
        const p: Point = [point[0] - along[1] * lane, point[1] + along[0] * lane]
        // The towpath vanishes where the lake pushes the planters outward.
        const squeezed = Math.abs(lane) < 5 && halfWidth(point) > 2.7
        if (open(p) && !squeezed) run.push(p)
        else close()
      }
      close()
    }
  }
  return found
}

export function crowd(street: Street): Walker[] {
  const random = seeded(19)
  const paths = routes(street)
  if (paths.length === 0) return []

  return MIX.map((origin, i): Walker => {
    const route = paths[Math.floor(random() * paths.length)]
    return {
      // One in five keeps an eye on you. Spaced by a stride that crosses the
      // origin groups, so the watchers are not all of one kind.
      look: { ...look(origin, random), watchful: (i * 7) % WATCHFUL_ONE_IN === 0 },
      route: random() < 0.5 ? route : route.toReversed(),
      speed: 1 + random() * 0.6,
      start: random() * 200,
    }
  })
}
