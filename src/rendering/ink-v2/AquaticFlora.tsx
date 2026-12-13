import { useMemo } from 'react'
import { CHROMA } from '../../chroma/gamut.ts'
import { Paint } from '../Paint.tsx'
import { aquaticFlora } from '../../street/aquaticFlora.ts'
import type { Plank } from '../../street/boardwalk.ts'
import type { Point, Street } from '../../street/types.ts'
import { Batch } from '../../scene/Batch.tsx'
import {
  lotusCorolla,
  lotusLamina,
  padLamina,
  padRim,
  reedClump,
  victoriaCorolla,
} from './hydrophyteForms.ts'
import { hydrophyteInstances } from './hydrophyteInstances.ts'
import { padVenation } from './padVenation.ts'

const COLOUR = CHROMA.aquaticFlora

// Built once and shared: every pad, leaf and flower is a copy of one of these.
const FORMS = {
  lamina: padLamina(),
  rim: padRim(),
  victoria: victoriaCorolla(),
  leaf: lotusLamina(),
  lotus: lotusCorolla(),
  reeds: reedClump(),
}

/**
 * The flooded street's giant water plants (ink-v2): Victoria pads with their lips and
 * flowers on the water, lotus leaves and flowers held up on stalks, reeds by the walls.
 * Hundreds of each, drawn as eight instanced batches. Not solid: the walker wades
 * through them. `keepOut`: extra polygons to leave open water, such as a moored boat.
 */
export function AquaticFlora({
  street,
  planks,
  keepOut,
}: {
  street: Street
  planks: Plank[]
  keepOut?: Point[][]
}) {
  const batches = useMemo(
    () => hydrophyteInstances(aquaticFlora(street, planks, keepOut)),
    [street, planks, keepOut],
  )
  const veins = useMemo(() => padVenation(), [])
  return (
    <>
      <Batch items={batches.laminae} receiveShadow>
        <primitive object={FORMS.lamina} attach="geometry" />
        <Paint color={COLOUR.wash} map={veins} />
      </Batch>
      <Batch items={batches.rims} receiveShadow>
        <primitive object={FORMS.rim} attach="geometry" />
        <Paint color={COLOUR.rim} doubleSided />
      </Batch>
      <Batch items={batches.victoriaFlowers}>
        <primitive object={FORMS.victoria} attach="geometry" />
        <Paint color={COLOUR.wash} doubleSided />
      </Batch>
      <Batch items={batches.leaves} castShadow receiveShadow>
        <primitive object={FORMS.leaf} attach="geometry" />
        <Paint color={COLOUR.wash} map={veins} doubleSided />
      </Batch>
      <Batch items={batches.stalks}>
        <cylinderGeometry args={[1, 1, 1, 5]} />
        <Paint color={COLOUR.stalk} />
      </Batch>
      <Batch items={batches.lotusFlowers}>
        <primitive object={FORMS.lotus} attach="geometry" />
        <Paint color={COLOUR.wash} doubleSided />
      </Batch>
      <Batch items={batches.pods}>
        <cylinderGeometry args={[1, 0.45, 1, 8]} />
        <Paint color={COLOUR.wash} />
      </Batch>
      <Batch items={batches.reeds} castShadow>
        <primitive object={FORMS.reeds} attach="geometry" />
        <Paint color={COLOUR.wash} doubleSided />
      </Batch>
    </>
  )
}
