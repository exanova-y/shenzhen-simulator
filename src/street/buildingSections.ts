// Breaks a building's single extrusion into the parts an illustrator would draw:
// podium, set-back tower, floor bands, parapets and a rooftop plant room.
import type { Building, Point } from './types.ts'

export type Part = 'wall' | 'band' | 'roof'

/** A prism: `ring` extruded from `base` to `top` metres. */
export interface Tier {
  part: Part
  ring: Point[]
  base: number
  top: number
}

const SHOP_TOP = 5 // bands start above the ground-floor shopfronts
const STOREY = 4
const TOWER_ABOVE = 36 // taller buildings get a podium and a set-back tower
const PODIUM = 24
const TOWER_BAND_EVERY = 3 // storeys; one line per floor would turn to solid ink far away
const CROWN_ABOVE = 100
/** m: the roof slab capping every shaft, whose top is what anyone on the roof stands on. */
export const CAP = 0.9

/** The top of a building's drawn roof: where walkers, masts and shacks stand. */
export const surface = (building: Building): number => building.height + CAP

function centre(ring: Point[]): Point {
  const sum = ring.reduce(([sx, sy], [x, y]) => [sx + x, sy + y], [0, 0])
  return [sum[0] / ring.length, sum[1] / ring.length]
}

/**
 * Moves every vertex `metres` away from (or, if negative, towards) the centroid.
 * Not a true polygon offset, but footprints here are near-convex and it cannot
 * self-intersect the way a naive edge offset does.
 */
function grow(ring: Point[], metres: number): Point[] {
  const [cx, cy] = centre(ring)
  const radius = ring.reduce((sum, [x, y]) => sum + Math.hypot(x - cx, y - cy), 0) / ring.length
  const k = Math.max(0.2, 1 + metres / radius)
  return ring.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k])
}

function shaft(ring: Point[], base: number, top: number, bandEvery: number): Tier[] {
  const tiers: Tier[] = [{ part: 'wall', ring, base, top }]
  const proud = grow(ring, 0.4)
  const first = Math.max(base + bandEvery, SHOP_TOP + STOREY)
  for (let z = first; z < top - 2; z += bandEvery) {
    tiers.push({ part: 'band', ring: proud, base: z, top: z + 0.5 })
  }
  // Parapet: a lip around the roof edge, which gives every roofline a double stroke.
  tiers.push({ part: 'roof', ring: grow(ring, 0.6), base: top, top: top + CAP })
  return tiers
}

export function massing({ footprint, height }: Building): Tier[] {
  if (height <= TOWER_ABOVE) {
    const tiers = shaft(footprint, 0, height, STOREY)
    if (height > 12) {
      tiers.push({ part: 'roof', ring: grow(footprint, -8), base: height + CAP, top: height + 4 })
    }
    return tiers
  }

  const tower = grow(footprint, -3)
  const crowned = height > CROWN_ABOVE
  const shoulder = crowned ? height * 0.88 : height
  const tiers = [
    ...shaft(footprint, 0, PODIUM, STOREY),
    ...shaft(tower, PODIUM + CAP, shoulder, STOREY * TOWER_BAND_EVERY),
  ]
  if (crowned) tiers.push(...shaft(grow(tower, -4), shoulder + CAP, height, STOREY * 2))
  tiers.push({
    part: 'roof',
    ring: grow(tower, crowned ? -9 : -6),
    base: height + CAP,
    top: height + 6,
  })
  return tiers
}
