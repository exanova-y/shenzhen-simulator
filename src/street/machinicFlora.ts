// Machine plants installed in the mall's planters: solar ferns, glass bulb flowers, gear
// blossoms and copper pipe arches, after src/octopus-garden.html. Placement only; no three.js.
import type { Bed } from './greenery.ts'
import { seeded } from './polygon.ts'
import type { Point } from './types.ts'

export type Specimen =
  /** a steel stem with photovoltaic fronds spiralling up it */
  | { kind: 'fern'; at: Point; height: number; twist: number }
  /** a copper stalk, leaning a little, with a glass bulb on top */
  | { kind: 'bulb'; at: Point; height: number; lean: [number, number]; size: number }
  /** a steel stem holding up a slowly turning gear, its face towards `facing` */
  | { kind: 'gear'; at: Point; height: number; radius: number; facing: number; spin: number }
  /** a half ring of copper pipe standing across the planter */
  | { kind: 'arch'; at: Point; angle: number; radius: number }

// Metres between installations along a planter, and kept clear of its ends.
const SPACING = 3.6
const MARGIN = 1.4
// What is planted at each station along a planter, in turn.
const ROTATION = ['fern', 'bulbs', 'gear', 'bulbs'] as const

/** Every specimen in every planter, the same on every visit. */
export function machinicFlora(beds: Bed[], seed = 1211): Specimen[] {
  const random = seeded(seed)
  const between = (a: number, b: number) => a + (b - a) * random()
  const found: Specimen[] = []
  beds.forEach((bed, b) => {
    const [c, s] = [Math.cos(bed.angle), Math.sin(bed.angle)]
    // A point `along` the planter's long side and `across` it, from its centre.
    const at = (along: number, across: number): Point => [
      bed.center[0] + c * along - s * across,
      bed.center[1] + s * along + c * across,
    ]
    const half = bed.length / 2 - MARGIN
    const side = bed.width / 2 - 0.7
    const stations = Math.max(1, Math.floor((2 * half) / SPACING) + 1)
    for (let k = 0; k < stations; k++) {
      const along = -half + (2 * half * k) / Math.max(1, stations - 1)
      const what = ROTATION[(k + b) % ROTATION.length]
      const across = between(-side, side)
      if (what === 'fern')
        found.push({
          kind: 'fern',
          at: at(along, across),
          height: between(2.2, 4.2),
          twist: between(0, 6.3),
        })
      else if (what === 'gear')
        found.push({
          kind: 'gear',
          at: at(along, across),
          height: between(1.6, 3),
          radius: between(0.35, 0.65),
          facing: between(0, 6.3),
          spin: between(0.15, 0.5) * (k % 2 ? 1 : -1),
        })
      else
        for (let n = 0; n < 3; n++)
          found.push({
            kind: 'bulb',
            at: at(along + between(-0.8, 0.8), between(-side, side)),
            height: between(0.7, 2.2),
            lean: [between(-0.1, 0.1), between(-0.1, 0.1)],
            size: between(0.1, 0.2),
          })
    }
    // A pipe arch across the middle of every other planter, like a pergola.
    if (b % 2 === 0)
      found.push({ kind: 'arch', at: bed.center, angle: bed.angle, radius: bed.width / 2 + 0.3 })
  })
  return found
}
