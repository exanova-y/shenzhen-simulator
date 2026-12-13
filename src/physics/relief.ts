/**
 * The street as solids the walker can stand on or bump into, in street metres
 * (x east, y north). Built from the same generators the scene draws, so the
 * physics and the picture cannot disagree. No three.js.
 */
import { BED } from '../street/greenery.ts'
import type { Species } from '../street/species.ts'
import { surface } from '../street/buildingSections.ts'
import type { Point, Street } from '../street/types.ts'
import { WATER_DEPTH } from '../street/water.ts'
import { mangroves, slab } from '../street/inundation.ts'
import { WORLD } from '../street/world.ts'

/** What a foot lands on, which decides how a step sounds. */
export type Material =
  | 'stone'
  | 'asphalt'
  | 'wood'
  | 'grass'
  | 'foliage'
  | 'concrete'
  | 'metal'
  // the flooded street's walkways: hollow split culms, which knock rather than thud
  | 'bamboo'

/**
 * A vertical prism rising from street level to `top`; or, for a pit, ground
 * sunk to `top`; or a skin: flat paving at street level that changes only
 * what underfoot is made of, never where the feet rest.
 */
export interface Solid {
  kind: 'mass' | 'pit' | 'skin'
  /** what its top is made of; the street off the paving is asphalt */
  material?: Material
  ring: Point[]
  top: number
  /** for a mass that overhangs (a tree's crown): its underside, which can be walked beneath */
  bottom?: number
  /** a trunk the walker can grip and climb */
  climbable?: boolean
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
// Bare trunk and crown radius as fractions of height, mirroring flora.ts. Bougainvillea is a shrub.
const CROWN: Partial<Record<Species, { trunk: number; spread: number }>> = {
  banyan: { trunk: 0.28, spread: 0.4 },
  camphor: { trunk: 0.38, spread: 0.32 },
  orchid: { trunk: 0.38, spread: 0.32 },
  orange: { trunk: 0.3, spread: 0.34 },
  palm: { trunk: 0.41, spread: 0.36 },
  mangrove: { trunk: 0.52, spread: 0.45 },
}
// A crown is only a floor where the walker fits under it (eye 1.7 m plus the head
// above it): a 2.5 m orange tree's crown would wall off its whole planter.
const HEADROOM = 1.85
// The floor of branches sits in the lower crown, and inside it, so whoever stands
// there stands among leaves, not on air at the crown's rim.
const BOUGHS = { depth: 0.6, reach: 0.8 } // fractions of the crown radius
// Hedge tiers mirror Greenery.tsx: each is inset from the bed and stands on its soil.
const HEDGE = [
  { inset: [3, 1.8], top: BED.height + 0.9 },
  { inset: [8, 3], top: BED.height + 1.3 },
]

export function solid(kind: Solid['kind'], ring: Point[], top: number, material?: Material): Solid {
  const xs = ring.map((p) => p[0])
  const ys = ring.map((p) => p[1])
  return {
    kind,
    ring,
    top,
    material,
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

/**
 * Every solid in the street: paving, buildings, planters, bridges, trunks and the sunken canal.
 * Flooded (ink-v2), the whole slab is water as deep as the canal, so the walker wades
 * wherever there is no deck, planter or building to stand on.
 */
export function relief(street: Street, flooded = false, plants = WORLD.plants): Solid[] {
  const { water, beds } = WORLD
  // Flooded, the planters and shrubs are gone and the trees stand in the water.
  const planting = flooded ? { beds: [], plants: mangroves(plants) } : { beds, plants }
  const solids: Solid[] = []
  for (const building of street.buildings) {
    solids.push(solid('mass', building.footprint, surface(building), 'concrete'))
  }
  // Flooded, there is no paving: the slab is all water, walked through where nothing stands.
  if (flooded) solids.push(solid('pit', slab(street), -WATER_DEPTH))
  else
    for (const surface of street.surfaces) solids.push(solid('skin', surface.outline, 0, 'stone'))
  for (const basin of water.basins) solids.push(solid('pit', basin, -WATER_DEPTH))
  for (const { center, angle, span } of water.bridges) {
    solids.push(solid('mass', rectangle(center, angle, DECK.width, span), DECK.top, 'wood'))
    for (const side of [-1, 1]) {
      const rail = rectangle(center, angle, RAIL.width, span, side * RAIL.offset)
      solids.push(solid('mass', rail, RAIL.top, 'wood'))
    }
  }
  for (const { kind, center, angle, length, width } of planting.beds) {
    solids.push(solid('mass', rectangle(center, angle, length, width), BED.height, 'grass'))
    if (kind !== 'hedge') continue
    for (const { inset, top } of HEDGE) {
      const tier = rectangle(center, angle, length - inset[0], width - inset[1])
      solids.push(solid('mass', tier, top, 'foliage'))
    }
  }
  for (const { species, position, height } of planting.plants) {
    const [x, y, soil] = position
    const crown = CROWN[species]
    if (!crown) {
      solids.push(solid('mass', circle([x, y], height * SHRUB_RATIO), soil + height, 'foliage'))
      continue
    }
    const base = soil + height * crown.trunk
    const radius = height * crown.spread
    const boughs = base + radius * BOUGHS.depth
    // A trunk with a crown floor ends at it, so climbing it comes out among the branches;
    // one without (a small tree) is climbed to the top of the tree.
    const roomy = base - soil >= HEADROOM
    const trunk = solid(
      'mass',
      circle([x, y], height * TRUNK_RATIO),
      roomy ? boughs : soil + height,
      'wood',
    )
    // Crown first: where both tops meet, a footstep there takes the first match, and should rustle.
    if (roomy)
      solids.push({
        ...solid('mass', circle([x, y], radius * BOUGHS.reach), boughs, 'foliage'),
        bottom: base,
      })
    solids.push({ ...trunk, climbable: true })
  }
  return solids
}
