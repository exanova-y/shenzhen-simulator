import { useMemo } from 'react'
import { Matrix4, Quaternion, Vector3 } from 'three'
import { BED, plant } from '../street/greenery.ts'
import type { Bed } from '../street/greenery.ts'
import type { Point, Street } from '../street/types.ts'
import { Batch } from './Batch.tsx'
import type { Placement } from './Batch.tsx'
import { toRibbon } from './geometry.ts'
import { Paint } from '../rendering/Paint.tsx'
import { PIGMENT } from '../rendering/pigment.ts'
import { GreenerySpecies } from './GreenerySpecies.tsx'
import type { Detail } from './lodPlants.ts'
import { TEXTURE } from './textures.ts'

const KERB = 0.35 // granite rim width, metres
const UP = new Vector3(0, 0, 1)
const UPRIGHT = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2)

/** Granite rims, lawns and clipped hedges of every bed, as boxes for three batches. */
function planters(beds: Bed[]) {
  const stone: Placement[] = []
  const lawn: Placement[] = []
  const hedge: Placement[] = []
  for (const bed of beds) {
    const frame = new Matrix4().compose(
      new Vector3(bed.center[0], bed.center[1], 0),
      new Quaternion().setFromAxisAngle(UP, bed.angle),
      new Vector3(1, 1, 1),
    )
    const box = (z: number, length: number, width: number, height: number) =>
      frame
        .clone()
        .multiply(new Matrix4().makeTranslation(0, 0, z))
        .multiply(new Matrix4().makeScale(length, width, height))
    const hedged = bed.kind === 'hedge'
    stone.push({ matrix: box(BED.height / 2 - 0.03, bed.length, bed.width, BED.height - 0.06) })
    lawn.push({
      matrix: box(BED.height / 2, bed.length - 2 * KERB, bed.width - 2 * KERB, BED.height),
      color: hedged ? '#c3d68c' : '#a9c97a',
    })
    if (hedged) {
      // Two clipped tiers, like the stepped box hedges in the mall's planters.
      hedge.push(
        {
          matrix: box(BED.height + 0.45, bed.length - 3, bed.width - 1.8, 0.9),
          color: '#6f9d58',
        },
        { matrix: box(BED.height + 1.05, bed.length - 8, bed.width - 3, 0.5), color: '#557f4a' },
      )
    }
  }
  return { stone, lawn, hedge }
}

function Carpet({ line }: { line: Point[] }) {
  const geometry = useMemo(() => toRibbon(line, 1.5), [line])
  return (
    <mesh geometry={geometry} position-z={BED.height + 0.04}>
      <Paint color="#f06a9c" map={TEXTURE.carpet} />
    </mesh>
  )
}

/** Planters down the mall with flower carpets, hedges and topiary, and the planted species. */
export function Greenery({ street, detail }: { street: Street; detail: Detail }) {
  const { beds, plants, blobs, trunks, carpets } = useMemo(() => plant(street), [street])
  const boxes = useMemo(() => planters(beds), [beds])
  const balls = useMemo(
    () =>
      blobs.map(({ position, radius, color }) => ({
        matrix: new Matrix4().makeScale(radius, radius, radius).setPosition(...position),
        color,
      })),
    [blobs],
  )
  const stems = useMemo(
    () =>
      trunks.map(({ position, height, radius }) => ({
        // Cylinders are built along y; the street's up axis is z.
        matrix: new Matrix4().compose(
          new Vector3(position[0], position[1], height / 2),
          UPRIGHT,
          new Vector3(radius, height, radius),
        ),
      })),
    [trunks],
  )
  return (
    <>
      <Batch items={boxes.stone} castShadow receiveShadow>
        <boxGeometry />
        <Paint color={PIGMENT.granite} />
      </Batch>
      <Batch items={boxes.lawn} receiveShadow>
        <boxGeometry />
        <Paint color="#ffffff" map={TEXTURE.lawn} />
      </Batch>
      <Batch items={boxes.hedge} castShadow>
        <boxGeometry />
        <Paint color="#ffffff" />
      </Batch>
      {carpets.map((line, i) => (
        <Carpet key={i} line={line} />
      ))}
      <GreenerySpecies plants={plants} detail={detail} />
      <Batch items={balls} castShadow>
        <icosahedronGeometry args={[1, 1]} />
        {/* Plain cel shading: leaves drawn on a ball read as wallpaper, not foliage. */}
        <Paint color="#ffffff" />
      </Batch>
      <Batch items={stems} castShadow>
        <cylinderGeometry args={[1, 1, 1, 8]} />
        <Paint color={PIGMENT.wood} />
      </Batch>
    </>
  )
}
