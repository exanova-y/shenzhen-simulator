// Lays out planters, shrubs and trees along the mall centreline.
import { cellOf, inside } from '../physics/torus.ts'
import { FLORA } from '../scene/flora.ts'
import { contains, distanceToLine, seeded, stations } from './polygon.ts'
import type { Station } from './polygon.ts'
import { HABIT } from './species.ts'
import type { Plant, Species } from './species.ts'
import type { Point, Street } from './types.ts'
import { canal, halfWidth } from './water.ts'

export type BedKind = 'bougainvillea' | 'hedge'

export interface Bed {
  kind: BedKind
  center: Point
  /** radians, direction of the long side */
  angle: number
  length: number
  width: number
}

/** A ball of foliage or blossom. */
export interface Blob {
  position: [x: number, y: number, z: number]
  radius: number
  color: string
}

export interface Trunk {
  position: Point
  height: number
  radius: number
}

export interface Planting {
  beds: Bed[]
  /** trees and shrubs drawn from models */
  plants: Plant[]
  /** clipped topiary balls */
  blobs: Blob[]
  trunks: Trunk[]
  /** winding strips of ground-cover flowers, as centrelines */
  carpets: Point[][]
}

export const BED = { length: 20, width: 5, height: 0.5 }
const BED_SPACING = 30
const BED_OFFSET = 7 // metres either side of the axis, leaving a 9 m central aisle
const SHORE_PATH = 2 // metres of paving between water and planter
const TREE_SPACING = 15
const TREE_OFFSET = 17
const ROAD_CLEARANCE = 9
// A bed cut by the torus's seam is shortened to end inside the cell, a metre at a time, down
// to this; shorter than that, it is left out.
const SHORTEST_BED = 10
const TRIM = 1
const LEEWAY = 0.5 // metres a crown may reach past its drawn spread (the models are not round)

// The order trees repeat in down each side; the two sides are offset by half a cycle.
const AVENUE: Species[] = ['banyan', 'camphor', 'orchid', 'palm', 'camphor', 'orchid']
const FOLIAGE = ['#5f8f52', '#6f9d58', '#557f4a']

export function plant(street: Street): Planting {
  const random = seeded(7)
  const pick = (colors: string[]) => colors[Math.floor(random() * colors.length)]
  const roads = street.paths.filter((path) => path.kind === 'road')
  const { basins } = canal(street)
  // Nothing is planted across the seams of the torus's cell, where it would be cut open.
  const cell = cellOf(street)
  const enclosed = (p: Point, margin = 0) => !cell || inside(cell, p, margin)
  const free = (p: Point) =>
    !basins.some((basin) => contains(basin, p)) &&
    street.surfaces.some((s) => contains(s.outline, p)) &&
    !street.buildings.some((b) => contains(b.footprint, p)) &&
    roads.every((road) => distanceToLine(road.line, p) > ROAD_CLEARANCE)
  const shift = ({ point, along }: Station, forward: number, left: number): Point => [
    point[0] + along[0] * forward - along[1] * left,
    point[1] + along[1] * forward + along[0] * left,
  ]

  const planting: Planting = { beds: [], plants: [], blobs: [], trunks: [], carpets: [] }
  const grow = (species: Species, x: number, y: number, z: number) => {
    const [min, max] = HABIT[species].height
    const height = min + random() * (max - min)
    const turn = random() * Math.PI * 2
    // Drawn after both draws, so the plants that stay keep the sizes they had before.
    if (!enclosed([x, y], height * FLORA[species].spread + LEEWAY)) return
    planting.plants.push({ species, position: [x, y, z], height, turn })
  }
  const axes = street.paths.filter((path) => path.kind === 'axis')

  for (const axis of axes) {
    stations(axis.line, BED_SPACING, BED_SPACING / 2).forEach((station, index) => {
      for (const side of [1, -1]) {
        // Beds keep a path's width from the water, stepping outward round the lake.
        const shore = Math.max(
          ...[-1, 0, 1].map((u) => halfWidth(shift(station, (u * BED.length) / 2, 0))),
        )
        const offset = Math.max(BED_OFFSET, shore + SHORE_PATH + BED.width / 2)
        const at = (forward: number, across: number) =>
          shift(station, forward, side * (offset + across))
        // The bed runs from `lo` to `hi` metres along its station, trimmed back from a seam.
        const edge = (u: number) => [-1, 1].map((v) => at(u, (v * BED.width) / 2))
        let [lo, hi] = [-BED.length / 2, BED.length / 2]
        while (hi - lo >= SHORTEST_BED && !edge(lo).every((p) => enclosed(p))) lo += TRIM
        while (hi - lo >= SHORTEST_BED && !edge(hi).every((p) => enclosed(p))) hi -= TRIM
        if (hi - lo < SHORTEST_BED) continue
        if (![...edge(lo), ...edge(hi)].every(free)) continue
        const length = hi - lo
        const mid = (lo + hi) / 2
        // Alternate so each kind appears on both sides of the aisle.
        const kind: BedKind = (index + (side > 0 ? 0 : 1)) % 2 ? 'hedge' : 'bougainvillea'
        const angle = Math.atan2(station.along[1], station.along[0])
        planting.beds.push({ kind, center: at(mid, 0), angle, ...BED, length })

        if (kind === 'hedge') {
          // A potted kumquat at each end of the hedge, as shops set out for New Year.
          for (const end of [-1, 1]) {
            const [ox, oy] = at(mid + end * (length / 2 - 1.2), 0)
            grow('orange', ox, oy, BED.height)
          }
          continue
        }
        const wave = (u: number) => Math.sin(u * 0.55 + index) * 1.2
        const carpet: Point[] = []
        for (let u = lo + 1; u <= hi - 1; u += 1) {
          carpet.push(at(u, wave(u)))
        }
        planting.carpets.push(carpet)
        for (let u = lo + 1.5; u < hi - 1; u += 2.2) {
          // Blossom mounds follow the carpet; clipped green topiary stands beside them.
          const [bx, by] = at(u, wave(u) + (random() - 0.5))
          grow('bougainvillea', bx, by, BED.height)
          const [tx, ty] = at(u + 1, wave(u) + (random() > 0.5 ? 1.6 : -1.6))
          const stem = 0.9 + random() * 0.7
          planting.trunks.push({ position: [tx, ty], height: BED.height + stem, radius: 0.06 })
          planting.blobs.push({
            position: [tx, ty, BED.height + stem],
            radius: 0.6 + random() * 0.3,
            color: pick(FOLIAGE),
          })
        }
      }
    })

    stations(axis.line, TREE_SPACING, TREE_SPACING).forEach((station, index) => {
      for (const side of [1, -1]) {
        const [x, y] = shift(station, 0, side * TREE_OFFSET)
        if (free([x, y])) grow(AVENUE[(index + (side > 0 ? 0 : 3)) % AVENUE.length], x, y, 0)
      }
    })
  }
  return planting
}
