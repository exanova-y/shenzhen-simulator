import { useMemo } from 'react'
import { Matrix4, Quaternion, Vector3 } from 'three'
import { CHROMA } from '../../chroma/gamut.ts'
import { Paint } from '../Paint.tsx'
import { SEAT_TOP, type Disc } from '../../street/lagoon.ts'
import { seeded } from '../../street/polygon.ts'
import { WATER_LEVEL } from '../../street/water.ts'
import { Batch, type Placement } from '../../scene/Batch.tsx'

const COLOUR = CHROMA.giantLotus
// Two rings of petals, as fractions of the flower's radius: the outer flung wide, the inner
// cupped round the seat, so whoever sits in it is held at the waist and can see out.
const RINGS = [
  { count: 12, length: 0.8, width: 0.34, tilt: 1.05, base: 0.3, turn: 0 },
  { count: 9, length: 0.62, width: 0.3, tilt: 0.55, base: 0.27, turn: 0.5 },
]
const THICK = 0.07 // of the radius
const z = new Vector3(0, 0, 1)
const x = new Vector3(1, 0, 0)
const upright = new Quaternion().setFromAxisAngle(x, Math.PI / 2)

/** One petal: a flattened ellipsoid from the seat outward, leaning `tilt` from upright. */
function petal(center: [number, number], radius: number, yaw: number, ring: (typeof RINGS)[0]) {
  const [length, width] = [ring.length * radius, ring.width * radius]
  const lean = new Quaternion()
    .setFromAxisAngle(z, yaw)
    .multiply(new Quaternion().setFromAxisAngle(x, -ring.tilt))
  const out = ring.base * radius
  return new Matrix4()
    .makeTranslation(center[0] - Math.sin(yaw) * out, center[1] + Math.cos(yaw) * out, 0)
    .multiply(new Matrix4().makeRotationFromQuaternion(lean))
    .multiply(new Matrix4().makeTranslation(0, 0, length / 2))
    .multiply(new Matrix4().makeScale(width / 2, (THICK * radius) / 2, length / 2))
}

/** A round flat thing, `depth` thick, its top at `top`. */
const disc = ([cx, cy]: [number, number], r: number, top: number, depth: number): Placement => ({
  matrix: new Matrix4().compose(
    new Vector3(cx, cy, top - depth / 2),
    upright,
    new Vector3(r, depth, r),
  ),
})

/** The giant lotus on the flooded street's open water, each big enough to sit in (E). */
export function GiantLotus({ lotuses }: { lotuses: Disc[] }) {
  const { petals, seats, pads } = useMemo(() => {
    const petals: Placement[] = []
    lotuses.forEach(({ center, radius }, i) => {
      const random = seeded(900 + i)
      const spin = random() * Math.PI * 2
      for (const ring of RINGS)
        for (let k = 0; k < ring.count; k++) {
          const yaw = spin + ((k + ring.turn) / ring.count) * Math.PI * 2
          const color = COLOUR.petals[Math.floor(random() * COLOUR.petals.length)]
          const matrix = petal(center, radius, yaw, ring).premultiply(
            new Matrix4().makeTranslation(0, 0, SEAT_TOP - 0.25),
          )
          petals.push({ matrix, color })
        }
    })
    return {
      petals,
      seats: lotuses.map((l) => disc(l.center, l.radius * 0.3, SEAT_TOP, 0.4)),
      pads: lotuses.map((l) => disc(l.center, l.radius * 1.5, WATER_LEVEL + 0.03, 0.04)),
    }
  }, [lotuses])
  return (
    <>
      <Batch items={petals} castShadow>
        <sphereGeometry args={[1, 12, 8]} />
        <Paint color={CHROMA.aquaticFlora.wash} />
      </Batch>
      <Batch items={seats} castShadow receiveShadow>
        <cylinderGeometry args={[1, 0.8, 1, 18]} />
        <Paint color={COLOUR.pod} />
      </Batch>
      <Batch items={pads} receiveShadow>
        <cylinderGeometry args={[1, 1, 1, 28]} />
        <Paint color={COLOUR.pad} />
      </Batch>
    </>
  )
}
