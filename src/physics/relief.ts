/**
 * The street as solids the walker can stand on or bump into, in street metres
 * (x east, y north). Built from the same generators the scene draws, so the
 * physics and the picture cannot disagree. No three.js.
 */
import { BED, plant } from '../street/planting.ts'
import type { Point, Street } from '../street/types.ts'
import { canal, WATER_DEPTH } from '../street/water.ts'

/** A vertical prism rising from street level to `top`; or, for a pit, ground sunk to `top`. */
export interface Solid {
  kind: 'mass' | 'pit'
  ring: Point[]
  top: number
  /** axis-aligned bounds: minX, minY, maxX, maxY */
  box: [number, number, number, number]
}

// Heights mirror the meshes in Water.tsx (deck 0.24 thick, rails reaching 0.8).
const DECK = { width: 3, top: 0.24 }
const RAIL = { offset: 1.4, width: 0.12, top: 0.8 }
// Trunk radius as a fraction of tree height: about 0.4 m for a 12 m banyan.
const TRUNK_RATIO = 0.03
// Shrub collision sits a little inside the drawn foliage (bougainvillea crowns
// spread 0.62 × height in flora.ts), so leaves brush past before the body stops.
const SHRUB_RATIO = 0.5
const TOPIARY_SQUEEZE = 0.8
// Hedge tiers mirror Greenery.tsx: each is inset from the bed and stands on its soil.
const HEDGE = [
  { inset: [3, 1.8], top: BED.height + 0.9 },
  { inset: [8, 3], top: BED.height + 1.3 },
]

function solid(kind: Solid['kind'], ring: Point[], top: number): Solid {
  const xs = ring.map((p) => p[0])
  const ys = ring.map((p) => p[1])
  return {
    kind,
    ring,
    top,
    box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
  }
}

/** Rectangle `sizeX` × `sizeY` turned by `angle`, its centre shifted `offsetX` along local x. */
function rectangle(
  center: Point,
  angle: number,
  sizeX: number,
  sizeY: number,
  offsetX = 0,
): Point[] {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([u, v]): Point => {
    const x = offsetX + (u * sizeX) / 2
    const y = (v * sizeY) / 2
    return [center[0] + x * cos - y * sin, center[1] + x * sin + y * cos]
  })
}

/** An octagon: close enough to a trunk at walking scale, and reuses the ring test. */
function circle([cx, cy]: Point, radius: number): Point[] {
  return Array.from({ length: 8 }, (_, i): Point => {
    const a = (i / 8) * Math.PI * 2
    return [cx + radius * Math.cos(a), cy + radius * Math.sin(a)]
  })
}

/** Every solid in the street: buildings, planters, bridges, trunks and the sunken canal. */
export function relief(street: Street): Solid[] {
  const water = canal(street)
  const planting = plant(street)
  const solids: Solid[] = []
  for (const building of street.buildings) {
    solids.push(solid('mass', building.footprint, building.height))
  }
  for (const basin of water.basins) solids.push(solid('pit', basin, -WATER_DEPTH))
  for (const { center, angle, span } of water.bridges) {
    solids.push(solid('mass', rectangle(center, angle, DECK.width, span), DECK.top))
    for (const side of [-1, 1]) {
      const rail = rectangle(center, angle, RAIL.width, span, side * RAIL.offset)
      solids.push(solid('mass', rail, RAIL.top))
    }
  }
  for (const { kind, center, angle, length, width } of planting.beds) {
    solids.push(solid('mass', rectangle(center, angle, length, width), BED.height))
    if (kind !== 'hedge') continue
    for (const { inset, top } of HEDGE) {
      solids.push(solid('mass', rectangle(center, angle, length - inset[0], width - inset[1]), top))
    }
  }
  // Topiary: the clipped ball, not just its stem, since the ball hangs at head height.
  for (const { position, radius } of planting.blobs) {
    const ball = circle([position[0], position[1]], radius * TOPIARY_SQUEEZE)
    solids.push(solid('mass', ball, position[2] + radius))
  }
  for (const { species, position, height } of planting.plants) {
    const ratio = species === 'bougainvillea' ? SHRUB_RATIO : TRUNK_RATIO
    const top = position[2] + height
    solids.push(solid('mass', circle([position[0], position[1]], height * ratio), top))
  }
  return solids
}
