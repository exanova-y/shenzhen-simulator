/**
 * The server halls the cranes build on the roofs: which roofs, where each hall stands on its roof,
 * and the order they are laid in. No three.js.
 */
import { massing, surface } from './buildingSections.ts'
import { fits, local, plantRoom, rectangle } from './plotter.ts'
import { seeded } from './polygon.ts'
import { grain, lot } from './shacks.ts'
import type { Point, Street } from './types.ts'
import { WORLD } from './world.ts'
import { centre, deck } from './zipline.ts'
import { masts, row } from './ziplineSolarCells.ts'

/**
 * Metres. One prefabricated hall: a shipping container's footprint, racks inside, cooling on top.
 * Small enough that one crane can carry one, large enough to read as a building from the street.
 */
export const HALL = { width: 6, depth: 2.6, height: 3 }
const GAP = 0.8 // m between halls in a row: room to open a rack door
const ROOFS = 6
const MOST = 9 // halls on one roof
const FEWEST = 3 // a roof that fits fewer is no campus
const LOWEST = 30 // m; a real roof, not a canopy
// m; the cranes fly low, between the street and the roofs, so they build on the low roofs only.
const HIGHEST = 60
const SEED = 20261211

export interface Hall {
  /** which building, as an index into the street's */
  building: number
  centre: Point
  /** of the hall's length, from east: along the roof's longest edge */
  angle: number
  /** roof level, metres above the street */
  deck: number
  /** m across the street from the hall to the furthest of its building: the cranes climb before it */
  reach: number
  /** m above the street of the building's highest part (plant room, roof cap) */
  crest: number
}

/** What already stands on the roofs: shacks with their aprons, masts, solar rows. */
function furniture(): Point[][] {
  const solar = WORLD.solar.map((r) => rectangle(r.centre, r.angle, ...row(r.panels)))
  return [...WORLD.shacks.map(lot), ...masts(WORLD.spans), ...solar]
}

/** The halls one roof takes: a grid along its grain, filled from the middle out. */
function campus(street: Street, b: number, taken: Point[][], keep: (p: Point) => boolean) {
  const building = street.buildings[b]
  const ring = deck(building)
  const room = plantRoom(building)
  const angle = grain(ring)
  const mid = centre(ring)
  const reach = Math.max(...ring.map(([x, y]) => Math.hypot(x - mid[0], y - mid[1])))
  const [du, dv] = [HALL.width + GAP, HALL.depth + GAP]
  const spots: Point[] = []
  for (let i = -Math.ceil(reach / du); i <= reach / du; i++)
    for (let j = -Math.ceil(reach / dv); j <= reach / dv; j++)
      spots.push(local(mid, angle, [i * du, j * dv]))
  spots.sort(
    (p, q) => Math.hypot(p[0] - mid[0], p[1] - mid[1]) - Math.hypot(q[0] - mid[0], q[1] - mid[1]),
  )
  const tiers = massing(building)
  const crest = Math.max(...tiers.map((tier) => tier.top))
  const span = (spot: Point) =>
    Math.max(...tiers.flatMap((t) => t.ring.map(([x, y]) => Math.hypot(x - spot[0], y - spot[1]))))
  const halls: Hall[] = []
  const blocked = room ? [...taken, room] : [...taken]
  for (const spot of spots) {
    if (halls.length >= MOST) break
    if (!keep(spot) || !fits(ring, spot, angle, [HALL.width, HALL.depth], blocked, 0.6)) continue
    halls.push({
      building: b,
      centre: spot,
      angle,
      deck: surface(building),
      reach: span(spot),
      crest,
    })
    blocked.push(rectangle(spot, angle, HALL.width, HALL.depth))
  }
  return halls
}

/**
 * Every hall on every chosen roof, in the order the cranes lay them: round the roofs in turn, so
 * all the campuses grow together. `keep` limits where a hall may stand (the torus's cell).
 */
export function dataCentres(street: Street, keep: (p: Point) => boolean = () => true): Hall[] {
  const random = seeded(SEED)
  const taken = furniture()
  const order = street.buildings
    .map((b, i) => ({ b, i, key: random() }))
    .filter(({ b }) => b.height >= LOWEST && b.height <= HIGHEST)
    .sort((p, q) => p.key - q.key)
  const roofs: Hall[][] = []
  for (const { i } of order) {
    if (roofs.length >= ROOFS) break
    const halls = campus(street, i, taken, keep)
    if (halls.length >= FEWEST) roofs.push(halls)
  }
  const laid: Hall[] = []
  for (let k = 0; k < MOST; k++) for (const halls of roofs) if (halls[k]) laid.push(halls[k])
  return laid
}
