import { useMemo } from 'react'
import { Matrix4, Quaternion, Vector3 } from 'three'
import { BED } from '../street/greenery.ts'
import { WORLD } from '../street/world.ts'
import type { Bed } from '../street/greenery.ts'
import type { Point } from '../street/types.ts'
import { Batch } from './Batch.tsx'
import type { Placement } from './Batch.tsx'
import { toRibbon } from './geometry.ts'
import { Paint } from '../rendering/Paint.tsx'
import { PIGMENT } from '../chroma/palette.ts'
import { CHROMA } from '../chroma/gamut.ts'
import { V2 } from '../rendering/regime.ts'
import { GROUNDCOVER } from '../chroma/gamut.ts'
import { GreenerySpecies } from './GreenerySpecies.tsx'
import { Meadow } from './Meadow.tsx'
import { Umbra } from './Umbra.tsx'
import type { Detail } from './lodPlants.ts'
import { TEXTURE } from './textures.ts'

const KERB = 0.35 // granite rim width, metres
const UP = new Vector3(0, 0, 1)

/**
 * Granite rims and lawns of every bed, as boxes for two batches. The hedges are
 * Pyrrosia mounds planted along their beds (street/greenery.ts), drawn as a species.
 */
function planters(beds: Bed[]) {
  const stone: Placement[] = []
  const lawn: Placement[] = []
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
      // The ink look tells the beds apart by wash; v2 shows the grass scan untinted.
      color: V2 ? undefined : hedged ? GROUNDCOVER.hedge : GROUNDCOVER.shrubBed,
    })
  }
  return { stone, lawn }
}

/** A winding strip of bare earth down a bougainvillea bed, kept clear of grass (Meadow.tsx). */
function DirtStrip({ line }: { line: Point[] }) {
  const geometry = useMemo(() => toRibbon(line, 1.5), [line])
  return (
    <mesh geometry={geometry} position-z={BED.height + 0.01} receiveShadow>
      {/* v2: the soil scan; the ink look, an earth wash. */}
      <Paint color={V2 ? CHROMA.greenery.soilScan : GROUNDCOVER.soil} surface="lawn" />
    </mesh>
  )
}

/** Planters down the mall with dirt strips, and the planted species: shrubs, hedges, trees. */
export function Greenery({ detail }: { detail: Detail }) {
  const { beds, plants, strips: carpets } = WORLD
  const boxes = useMemo(() => planters(beds), [beds])
  return (
    <>
      <Batch items={boxes.stone} castShadow receiveShadow>
        <boxGeometry />
        {/* v2: the marble scan untinted; the ink look keeps the granite wash. */}
        <Paint color={V2 ? CHROMA.greenery.marbleScan : PIGMENT.granite} surface="marble" />
      </Batch>
      <Batch items={boxes.lawn} receiveShadow>
        <boxGeometry />
        <Paint color={CHROMA.greenery.lawn} map={TEXTURE.lawn} surface="lawn" />
      </Batch>
      {carpets.map((line, i) => (
        <DirtStrip key={i} line={line} />
      ))}
      <GreenerySpecies plants={plants} detail={detail} />
      {/* v2: a contact shadow at every trunk foot; the ink look has its own lines. */}
      {V2 && <Umbra plants={plants} />}
      {/* Grass and weeds over the lawns: v2 optics only, as the ink look draws lawns as wash. */}
      {V2 && <Meadow beds={beds} carpets={carpets} inset={KERB} />}
    </>
  )
}
