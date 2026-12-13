// Where each shop of the flooded street moors its stall sampan, and who keeps it. Pure data: the
// scene (src/rendering/ink-v2/StallSampans.tsx) builds it. Invented people, none drawn from life.
import type { FLOTILLA } from '../chroma/flotilla.ts'
import type { Plank } from './boardwalk.ts'
import { contains, seeded } from './polygon.ts'
import type { Bay } from './storefronts.ts'
import type { Point } from './types.ts'
import type { Cut, Pose } from './vendors.ts'

type Paints = (typeof FLOTILLA)['vendors']

/** Boat metres: bow towards +x along the shop's wall, +y towards the wall, z up from the water. */
export const STALL = {
  /** centre to bow, and to stern */
  half: 3.1,
  /** centre to either side */
  beam: 0.9,
  /** the canopy's fore and aft ends, over the stern half */
  canopy: [-2.6, 0.2] as [number, number],
}
// Metres from the wall to the boat's near side, tried in turn: the first clear of the walkways
// and the neighbours is taken. In close, as a stall keeps to its shop.
const GAPS = [0.6, 1.2, 2, 3, 4.2]
// Metres kept between neighbouring stalls' hulls.
const BERTH = 0.6

export interface Stall {
  /** which bay (shop) it belongs to, for its sign */
  bay: number
  center: Point
  /** radians from east: the bow's heading, along the wall */
  angle: number
  /** cast off to trade on the main waterway (StallSampans.tsx sails it); otherwise moored here */
  underway: boolean
  hawker: {
    pose: Pose
    cut: Cut
    skin: keyof Paints['skins']
    tress: keyof Paints['tresses']
    top: keyof Paints['cloths']
    bottom: keyof Paints['cloths']
    apron?: keyof Paints['cloths']
  }
}

const pick = <T>(rng: () => number, from: readonly T[]) => from[Math.floor(rng() * from.length)]

/** The hull's outline sampled round its edge, at a centre and heading, street metres. */
function outline(center: Point, along: Point): Point[] {
  const across: Point = [-along[1], along[0]]
  const points: Point[] = []
  for (const u of [-1, -0.5, 0, 0.5, 1])
    for (const v of [-1, 0, 1]) {
      const [a, b] = [u * STALL.half, v * STALL.beam]
      points.push([
        center[0] + along[0] * a + across[0] * b,
        center[1] + along[1] * a + across[1] * b,
      ])
    }
  return points
}

/** Planks near a point, by their bounding boxes: the full test is only run on these. */
function nearby(planks: { ring: Point[]; box: number[] }[], [x, y]: Point, reach: number) {
  return planks.filter(
    ({ box }) =>
      x > box[0] - reach && x < box[2] + reach && y > box[1] - reach && y < box[3] + reach,
  )
}

/**
 * A stall sampan for every shop (not the building entrances, `doors`), moored along its wall
 * in the flood, clear of the bamboo walkways where it can be; where no gap is clear, the one
 * that crowds them least. The keeper stands amidships facing out, a ware held out or arms down.
 * Every other one is `underway`: its mooring is only where it would lie.
 */
export function stalls(
  bays: Bay[],
  doors: Map<number, string>,
  planks: Plank[],
  paints: Paints,
): Stall[] {
  const boxed = planks.map(({ ring }) => {
    const xs = ring.map((p) => p[0])
    const ys = ring.map((p) => p[1])
    return { ring, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }
  })
  const placed: Point[] = []
  const result: Stall[] = []
  bays.forEach((bay, i) => {
    if (doors.has(i)) return
    let best: { center: Point; crowding: number } | null = null
    for (const gap of GAPS) {
      const out = gap + STALL.beam
      const center: Point = [
        bay.center[0] + bay.normal[0] * out,
        bay.center[1] + bay.normal[1] * out,
      ]
      const near = nearby(boxed, center, STALL.half + 1)
      const crowding =
        outline(center, bay.along).filter((p) => near.some(({ ring }) => contains(ring, p)))
          .length +
        placed.filter(
          (p) => Math.hypot(p[0] - center[0], p[1] - center[1]) < 2 * STALL.half + BERTH,
        ).length *
          15
      if (!best || crowding < best.crowding) best = { center, crowding }
      if (crowding === 0) break
    }
    placed.push(best!.center)
    const rng = seeded(i * 7919 + 13)
    const cloths = Object.keys(paints.cloths) as (keyof Paints['cloths'])[]
    result.push({
      bay: i,
      center: best!.center,
      angle: Math.atan2(bay.along[1], bay.along[0]),
      // Every other shop is out on the water, so the waterway is busy and the walls still lined.
      underway: result.length % 2 === 1,
      hawker: {
        pose: rng() < 0.5 ? 'offer' : 'idle',
        cut: pick(rng, ['crop', 'bun', 'bob', 'cap', 'shaved'] as const),
        skin: pick(rng, Object.keys(paints.skins) as (keyof Paints['skins'])[]),
        tress: pick(rng, Object.keys(paints.tresses) as (keyof Paints['tresses'])[]),
        top: pick(rng, cloths),
        bottom: pick(rng, cloths),
        apron: rng() < 0.4 ? pick(rng, cloths) : undefined,
      },
    })
  })
  return result
}
