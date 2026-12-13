import { useMemo } from 'react'
import { Matrix4, Quaternion, Vector3 } from 'three'
import { BED } from '../street/greenery.ts'
import { WORLD } from '../street/world.ts'
import { streetPlants } from '../rendering/default/camphorStudy.ts'
import type { Bed } from '../street/greenery.ts'
import type { Point } from '../street/types.ts'
import { Batch } from './Batch.tsx'
import type { Placement } from './Batch.tsx'
import { toRibbon } from './geometry.ts'
import { Paint } from '../rendering/Paint.tsx'
import { KERB, MarbleRims } from './MarbleRims.tsx'
import { CHROMA } from '../chroma/gamut.ts'
import { V2 } from '../rendering/regime.ts'
import { GROUNDCOVER } from '../chroma/gamut.ts'
import { GreenerySpecies } from './GreenerySpecies.tsx'
import { Meadow } from './Meadow.tsx'
import { Umbra } from './Umbra.tsx'
import type { Detail } from './lodPlants.ts'
import { TEXTURE } from './textures.ts'

const UP = new Vector3(0, 0, 1)

/**
 * Lawns of every bed in a single batch. The hedges are
 * Pyrrosia mounds planted along their beds (street/greenery.ts), drawn as a species.
 */
function planters(beds: Bed[]) {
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
    lawn.push({
      matrix: box(BED.height / 2, bed.length - 2 * KERB, bed.width - 2 * KERB, BED.height),
      // The ink look tells the beds apart by wash; v2 shows the grass scan untinted.
      color: V2 ? undefined : hedged ? GROUNDCOVER.hedge : GROUNDCOVER.shrubBed,
    })
  }
  return lawn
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
      <MarbleRims beds={beds} />
      <Batch items={boxes} receiveShadow>
        <boxGeometry />
        {/* The inked grass tile is v2's alone: in the ink look its strokes read as black crosses
            under the meadow, so the lawn is the bed's plain wash. */}
        <Paint color={CHROMA.greenery.lawn} map={V2 ? TEXTURE.lawn : undefined} surface="lawn" />
      </Batch>
      {carpets.map((line, i) => (
        <DirtStrip key={i} line={line} />
      ))}
      <GreenerySpecies plants={streetPlants} detail={detail} />
      {/* v2: a contact shadow at every trunk foot; the ink look has its own lines. */}
      {V2 && <Umbra plants={plants} />}
      {/* Grass and weeds over the lawns; the ink look gets a thinner sowing (Meadow.tsx). */}
      <Meadow beds={beds} carpets={carpets} inset={KERB} />
    </>
  )
}
