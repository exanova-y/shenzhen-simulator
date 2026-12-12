// The flooded street (ink-v2): the whole slab one basin, as deep as the canal, so the
// buildings, planters and walkways stand in water; and where the vendors' sampan lies.
import { cellOf, inside } from '../physics/torus.ts'
import { contains, stations } from './polygon.ts'
import { HABIT, SHRUBS, type Plant } from './species.ts'
import type { Point, Street } from './types.ts'
import { HULL_PLAN } from './vendors.ts'
import { WATER_LEVEL, type Water } from './water.ts'

/** The slab's outline: the extent of the map, centred on the origin. */
export function slab(street: Street): Point[] {
  const [x, y] = [street.extent.width / 2, street.extent.length / 2]
  return [
    [-x, -y],
    [x, -y],
    [x, y],
    [-x, y],
  ]
}

/**
 * The flooded street's trees: a mangrove wherever the paved street has a tree,
 * rooted in the water where the planter was; the planters, hedges and shrubs
 * are gone, leaving the water open for the giant water plants.
 */
export function mangroves(plants: Plant[]): Plant[] {
  const [low, high] = HABIT.mangrove.height
  return plants
    .filter((plant) => !SHRUBS.includes(plant.species))
    .map((plant) => ({
      ...plant,
      species: 'mangrove',
      position: [plant.position[0], plant.position[1], WATER_LEVEL],
      // Sized from its turn, which is already random per tree: the same height every load.
      height: low + (high - low) * ((plant.turn / (2 * Math.PI)) % 1),
    }))
}

export interface Mooring {
  center: Point
  /** radians: the way the bow points, along the canal */
  angle: number
}

// Metres the hull's ends keep inside the cell, so no seam cuts the boat or its hovering drones.
const SEAM = 8

/**
 * Where the vendors' sampan lies: on the old canal's centreline, bow and stern
 * both over its water (clear of the walkways either side) and inside the
 * torus's cell, as far as it can be from the footbridges and the other boats.
 */
export function mooring(street: Street, water: Water): Mooring | null {
  const cell = cellOf(street)
  const taken = [...water.bridges.map((b) => b.center), ...water.boats.map((b) => b.center)]
  let best: Mooring | null = null
  let room = -Infinity
  for (const axis of street.paths.filter((path) => path.kind === 'axis')) {
    for (const { point, along } of stations(axis.line, 2, 0)) {
      const ends = [1, -1].map((end): Point => [
        point[0] + along[0] * end * HULL_PLAN.half,
        point[1] + along[1] * end * HULL_PLAN.half,
      ])
      const afloat = ends.every((end) => water.basins.some((basin) => contains(basin, end)))
      if (!afloat || (cell && !ends.every((end) => inside(cell, end, SEAM)))) continue
      const clear = Math.min(...taken.map((t) => Math.hypot(t[0] - point[0], t[1] - point[1])))
      if (clear > room) {
        room = clear
        best = { center: point, angle: Math.atan2(along[1], along[0]) }
      }
    }
  }
  return best
}
