// The flooded street's giant water plants (ink-v2), as data: Victoria pads afloat in
// patches, stands of lotus, and reed clumps against the walls. Kept clear of the
// buildings, the walkways, the canal (the boats sail there) and the footbridges.
// Drawn by rendering/ink-v2/AquaticFlora.tsx. No three.js.
import type { Plank } from './boardwalk.ts'
import { Clearance } from './clearance.ts'
import { seeded } from './polygon.ts'
import type { Point, Street } from './types.ts'
import { WORLD } from './world.ts'

export type Bloom = 'white' | 'pink'

/** A Victoria pad lying on the water. */
export interface Pad {
  center: Point
  /** metres, to the outside of the lip */
  radius: number
  /** metres the lip stands up */
  lip: number
  /** radians: where the notch in the rim faces */
  angle: number
  bloom?: Bloom
}

/** A lotus leaf held up on its stalk, which meets it at the middle. */
export interface Leaf {
  center: Point
  radius: number
  /** metres above the water */
  height: number
  /** metres the edge stands above the middle: deep for a cupped leaf */
  cup: number
  /** radians the leaf leans from level, and which way */
  tilt: number
  angle: number
}

/** A lotus stalk topped by a flower or, once the petals fall, its seed pod. */
export interface Scape {
  center: Point
  height: number
  flower?: Bloom
  /** for a pod: dried brown rather than ripening green */
  dried: boolean
}

export interface ReedClump {
  center: Point
  height: number
  angle: number
}

export interface AquaticFlora {
  pads: Pad[]
  leaves: Leaf[]
  scapes: Scape[]
  reeds: ReedClump[]
}

// Metres kept clear of each obstacle's edge (from a pad's or leaf's rim, not its middle).
export const CLEAR = { building: 0.5, plank: 0.6, bridge: 1, keepOut: 0.3, tree: 0.8 }
// Patches sought of each kind. Pads and lotus gather near the walkways, where they are seen.
const PATCHES = { pads: 190, lotus: 42, reeds: 40 }

/**
 * Where every water plant stands, the same on every load. `keepOut` adds polygons to
 * leave open, such as the vendors' sampan.
 */
export function aquaticFlora(
  street: Street,
  planks: Plank[],
  keepOut: Point[][] = [],
): AquaticFlora {
  const random = seeded(0x7ea1)
  const fixed = new Clearance(2.5) // reach: the widest pad plus the walkways' margin
  for (const { footprint } of street.buildings) fixed.ring(footprint, CLEAR.building)
  for (const { ring } of planks) fixed.ring(ring, CLEAR.plank)
  for (const basin of WORLD.water.basins) fixed.ring(basin, 0)
  for (const ring of keepOut) fixed.ring(ring, CLEAR.keepOut)
  for (const { center, span } of WORLD.water.bridges) fixed.disc(center, span / 2 + CLEAR.bridge)
  for (const { position, height } of WORLD.plants)
    if (height > 4) fixed.disc([position[0], position[1]], CLEAR.tree)
  // What already floats or stands in the water, so nothing is placed through it.
  const afloat = new Clearance(3.2) // reach: two of the widest pads side by side
  const [hw, hl] = [street.extent.width / 2 - 1, street.extent.length / 2 - 1]
  const onSlab = ([x, y]: Point) => Math.abs(x) < hw && Math.abs(y) < hl
  const around = ([x, y]: Point, spread: number): Point => {
    const [r, a] = [spread * Math.sqrt(random()), random() * Math.PI * 2]
    return [x + r * Math.cos(a), y + r * Math.sin(a)]
  }
  // A spot a few metres off some walkway, seen from it.
  const beside = (): Point => {
    const { ring } = planks[Math.floor(random() * planks.length)]
    return around(ring[Math.floor(random() * ring.length)], 2.5 + random() * 9)
  }
  const free = (p: Point, room: number, floating: number) =>
    onSlab(p) && fixed.room(p) >= room && afloat.room(p) >= floating
  const flora: AquaticFlora = { pads: [], leaves: [], scapes: [], reeds: [] }
  if (!planks.length) return flora

  for (let tries = 0, n = 0; n < PATCHES.pads && tries < PATCHES.pads * 20; tries++) {
    const middle = beside()
    if (!free(middle, 1.2, 0.5)) continue
    n++
    const [count, spread] = [4 + Math.floor(random() * 9), 2 + random() * 4]
    for (let k = 0, placed = 0; placed < count && k < count * 5; k++) {
      const center = around(middle, spread)
      const radius = 0.75 + 0.75 * Math.sqrt(random())
      if (!free(center, radius, radius + 0.05)) continue
      placed++
      afloat.disc(center, radius)
      const chance = random()
      const bloom: Bloom | undefined = chance < 0.1 ? 'white' : chance < 0.15 ? 'pink' : undefined
      const [lip, angle] = [0.05 + random() * 0.05, random() * Math.PI * 2]
      flora.pads.push({ center, radius, lip, angle, bloom })
    }
  }

  const stalks: Point[] = []
  for (let tries = 0, n = 0; n < PATCHES.lotus && tries < PATCHES.lotus * 20; tries++) {
    const middle = beside()
    if (!free(middle, 0.8, 1)) continue
    n++
    const [count, spread] = [6 + Math.floor(random() * 10), 1.2 + random() * 1.8]
    for (let k = 0; k < count; k++) {
      const center = around(middle, spread)
      const radius = 0.25 + random() * 0.2
      if (!free(center, radius, 0.3)) continue
      const cupped = random() < 0.3
      const cup = cupped ? 0.12 + random() * 0.12 : 0.02 + random() * 0.05
      const height = 0.5 + 1.3 * random() ** 1.5
      flora.leaves.push({
        center,
        radius,
        height,
        cup,
        tilt: random() * 0.35,
        angle: random() * Math.PI * 2,
      })
      stalks.push(center)
    }
    for (let k = Math.floor(2 + random() * 4); k > 0; k--) {
      const center = around(middle, spread * 0.8)
      if (!free(center, 0.25, 0.3)) continue
      const height = 1 + random() * 1
      const flower: Bloom | undefined =
        random() < 0.6 ? (random() < 0.7 ? 'pink' : 'white') : undefined
      flora.scapes.push({ center, height, flower, dried: !flower && random() < 0.4 })
      stalks.push(center)
    }
  }
  for (const stalk of stalks) afloat.disc(stalk, 0.05)

  // Reeds root in the silt along the walls, just clear of them.
  for (let tries = 0, n = 0; n < PATCHES.reeds && tries < PATCHES.reeds * 20; tries++) {
    const { footprint } = street.buildings[Math.floor(random() * street.buildings.length)]
    const i = Math.floor(random() * footprint.length)
    const [a, b] = [footprint[i], footprint[(i + 1) % footprint.length]]
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (length < 3) continue
    const [ux, uy] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length]
    const t = 1 + random() * (length - 2)
    const off = CLEAR.building + 0.15 + random() * 0.6
    // Either side of the edge: whichever is out of the building is clear of it.
    const sides = [1, -1].map((s): Point => [
      a[0] + ux * t - uy * off * s,
      a[1] + uy * t + ux * off * s,
    ])
    const middle = sides.find((p) => free(p, 0.1, 0.3))
    if (!middle) continue
    n++
    for (let k = 2 + Math.floor(random() * 4); k > 0; k--) {
      const along = (random() - 0.5) * 3
      const center: Point = [middle[0] + ux * along, middle[1] + uy * along]
      if (!free(center, 0.1, 0.3)) continue
      flora.reeds.push({ center, height: 1.2 + random() * 1.2, angle: random() * Math.PI * 2 })
    }
  }
  return flora
}
