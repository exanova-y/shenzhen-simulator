import { useMemo } from 'react'
import { Matrix4, Quaternion, Vector3 } from 'three'
import { CHROMA } from '../../chroma/gamut.ts'
import { Paint } from '../Paint.tsx'
import { RAFT_TOP, type Disc } from '../../street/lagoon.ts'
import { seeded } from '../../street/polygon.ts'
import { HABIT, SHRUBS, type Plant, type Species } from '../../street/species.ts'
import { Batch, type Placement } from '../../scene/Batch.tsx'
import { GreenerySpecies } from '../../scene/GreenerySpecies.tsx'
import type { Detail } from '../../scene/lodPlants.ts'

const COLOUR = CHROMA.floatingGarden
const RAFT = 0.3 // metres deep: culms lashed in two layers, mostly under the water
const SOIL = 0.12 // metres of soil heaped on the raft; its top is the walking surface, RAFT_TOP
const upright = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2)

/** A flat round slab: a cylinder (built along y) stood up, `depth` thick, its top at `top`. */
function slab({ center, radius }: Disc, top: number, depth: number): Placement {
  return {
    matrix: new Matrix4().compose(
      new Vector3(center[0], center[1], top - depth / 2),
      upright,
      new Vector3(radius, depth, radius),
    ),
  }
}

/**
 * The garden's planting: shrubs of the street's own kinds in a ring inside the
 * rim and one at the heart, a little smaller than in the planters, as if
 * kept low so the raft does not tip. Seeded per garden.
 */
function planting(gardens: Disc[]): Plant[] {
  const plants: Plant[] = []
  gardens.forEach(({ center, radius }, g) => {
    const random = seeded(500 + g)
    const ring = Math.max(4, Math.round(radius * 1.6))
    const pick = (): Species => SHRUBS[Math.floor(random() * SHRUBS.length)]
    const plant = (species: Species, at: [number, number]) => {
      const [lo, hi] = HABIT[species].height
      plants.push({
        species,
        position: [at[0], at[1], RAFT_TOP],
        height: (lo + random() * (hi - lo)) * 0.8,
        turn: random() * Math.PI * 2,
      })
    }
    for (let k = 0; k < ring; k++) {
      const a = (k / ring) * Math.PI * 2 + random() * 0.3
      const r = radius * (0.55 + random() * 0.2)
      plant(pick(), [center[0] + r * Math.cos(a), center[1] + r * Math.sin(a)])
    }
    plant(pick(), center)
  })
  return plants
}

/** Round floating gardens on the flooded street's open water: rafts of soil planted with shrubs. */
export function FloatingGardens({ gardens, detail }: { gardens: Disc[]; detail: Detail }) {
  const rafts = useMemo(() => gardens.map((g) => slab(g, RAFT_TOP - SOIL, RAFT)), [gardens])
  const beds = useMemo(
    () => gardens.map((g) => slab({ ...g, radius: g.radius - 0.25 }, RAFT_TOP, SOIL * 2)),
    [gardens],
  )
  const plants = useMemo(() => planting(gardens), [gardens])
  return (
    <>
      <Batch items={rafts} castShadow receiveShadow>
        <cylinderGeometry args={[1, 1, 1, 24]} />
        <Paint color={COLOUR.raft} />
      </Batch>
      <Batch items={beds} receiveShadow>
        <cylinderGeometry args={[1, 1, 1, 24]} />
        <Paint color={COLOUR.soil} />
      </Batch>
      <GreenerySpecies plants={plants} detail={detail} />
    </>
  )
}
