// Thirty pedestrians and the stretches of the mall each one paces.
import { CHROMA } from '../chroma/gamut.ts'
import { clear } from '../physics/clearance.ts'
import type { Station } from '../physics/clearance.ts'
import type { Relief } from '../physics/collision.ts'
import { look, MIX, MOODS } from './crowdDemographics.ts'
import type { Headwear, Look, Mood } from './crowdDemographics.ts'
import { contains, distanceToLine, seeded, stations } from './polygon.ts'
import type { Point, Street } from './types.ts'
import { halfWidth } from './water.ts'
import { WORLD } from './world.ts'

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
// Eight of the thirty wear something on their heads, by place in MIX: two
// yarmulkes among the Russian visitors, two turbans among the Indian, a hijab
// each among the African and Arab, and two white keffiyehs among the Arab. Set
// by index rather than drawn at random, which would shift everyone else's looks.
const HEADWEAR_COLOUR = CHROMA.crowd
const HEADWEAR: Record<number, Headwear> = {
  12: { kind: 'kippah', color: HEADWEAR_COLOUR.kippahNavy },
  15: { kind: 'kippah', color: HEADWEAR_COLOUR.kippahCharcoal },
  18: { kind: 'turban', color: HEADWEAR_COLOUR.turbanSaffron },
  21: { kind: 'turban', color: HEADWEAR_COLOUR.turbanBlue },
  25: { kind: 'hijab', color: HEADWEAR_COLOUR.hijabTeal },
  27: { kind: 'keffiyeh', color: HEADWEAR_COLOUR.keffiyeh },
  28: { kind: 'hijab', color: HEADWEAR_COLOUR.hijabLilac },
  29: { kind: 'keffiyeh', color: HEADWEAR_COLOUR.keffiyeh },
}
const SHORTEST = 24 // metres; a shorter run is not worth pacing

/**
 * Half the crowd wears an expression, the moods in turn. The stride 11 is prime
 * to 6, so over the thirty people each residue comes up five times and the
 * expressive ones are spread across the origin groups rather than bunched in one.
 * Using the index rather than the random stream leaves everyone's looks unchanged.
 */
function moodOf(i: number): Mood | undefined {
  const slot = (i * 11) % (MOODS.length * 2)
  return slot < MOODS.length ? MOODS[slot] : undefined
}

const length = (run: Point[]) =>
  run.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - run[i][0], p[1] - run[i][1]), 0)

/** The lanes of the mall, steered clear of planters and trunks; walked by people, ridden by scooters. */
export function routes(street: Street, relief: Relief): Point[][] {
  const roads = street.paths.filter((path) => path.kind === 'road')
  const { basins } = WORLD.water
  const open = (p: Point) =>
    street.surfaces.some((s) => contains(s.outline, p)) &&
    !street.buildings.some((b) => contains(b.footprint, p)) &&
    !basins.some((basin) => contains(basin, p)) &&
    roads.every((road) => distanceToLine(road.line, p) > ROAD_CLEARANCE)

  const found: Point[][] = []
  for (const axis of street.paths.filter((path) => path.kind === 'axis')) {
    for (const lane of LANES.flatMap((offset) => [offset, -offset])) {
      // Lanes are cut where they leave the paving; the pieces are then steered
      // round planters, shrubs and trunks, and cut again where they cannot be.
      let piece: Station[] = []
      const close = () => {
        for (const run of clear(piece, relief, open)) if (length(run) >= SHORTEST) found.push(run)
        piece = []
      }
      for (const { point, along } of stations(axis.line, STEP, STEP / 2)) {
        const normal: Point = [-along[1], along[0]]
        const p: Point = [point[0] + normal[0] * lane, point[1] + normal[1] * lane]
        // The towpath vanishes where the lake pushes the planters outward.
        const squeezed = Math.abs(lane) < 5 && halfWidth(point) > 2.7
        if (open(p) && !squeezed) piece.push({ point: p, normal })
        else close()
      }
      close()
    }
  }
  return found
}

// Half the crowd is on their phones: three reading and two on calls in every
// ten people. Set by position in the crowd rather than drawn at random, so it is
// exactly 50%, and on every other person, so each origin group (MIX is ordered
// by origin) gets its share.
// prettier-ignore
const PHONES: (Walker['look']['phone'] | undefined)[] = [
  undefined, 'reading', undefined, 'call', undefined,
  'reading', undefined, 'reading', undefined, 'call',
]

/** The crowd, each walker on one of `paths` (by default every lane of the mall). */
export function crowd(
  street: Street,
  relief: Relief,
  paths: Point[][] = routes(street, relief),
): Walker[] {
  const random = seeded(19)
  if (paths.length === 0) return []

  return MIX.map((origin, i): Walker => {
    const phone = PHONES[i % PHONES.length]
    const route = paths[Math.floor(random() * paths.length)]
    return {
      // One in five keeps an eye on you. Spaced by a stride that crosses the
      // origin groups, so the watchers are not all of one kind.
      look: {
        ...look(origin, random),
        watchful: (i * 7) % WATCHFUL_ONE_IN === 0,
        mood: moodOf(i),
        headwear: HEADWEAR[i],
        // Someone on their phone has no attention to spare for glancing about.
        ...(phone && { phone, glances: false }),
      },
      route: random() < 0.5 ? route : route.toReversed(),
      speed: 1 + random() * 0.6,
      start: random() * 200,
    }
  })
}
