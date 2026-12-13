import { useMemo } from 'react'
import type { Plank } from '../../street/boardwalk.ts'
import { mangroves, slab } from '../../street/inundation.ts'
import { cellOf } from '../../physics/torus.ts'
import { WORLD } from '../../street/world.ts'
import { rim, type Lagoon } from '../../street/lagoon.ts'
import { AquaticFlora } from './AquaticFlora.tsx'
import { FloatingGardens } from './FloatingGardens.tsx'
import { GiantLotus } from './GiantLotus.tsx'
import { GreenerySpecies } from '../../scene/GreenerySpecies.tsx'
import type { Detail } from '../../scene/lodPlants.ts'
import type { Street } from '../../street/types.ts'
import type { Water } from '../../street/water.ts'
import { Boardwalks } from './Boardwalks.tsx'
import { Shops } from '../../scene/Shops.tsx'
import { StallSampans } from './StallSampans.tsx'
import { RoamingSampans } from './RoamingSampans.tsx'
import { Basin } from '../../scene/Water.tsx'

/**
 * What only the flooded street has (ink-v2): water over the whole slab, round
 * the canal's own basins, the bamboo walkways over it, the vendors' sampans
 * sailing the waterways, and every shop a stall sampan at its wall, where the
 * paved street has shopfronts; the building entrances stay.
 */
export function Flood({
  street,
  water,
  planks,
  lagoon,
  detail,
}: {
  lagoon: Lagoon
  street: Street
  water: Water
  planks: Plank[]
  detail: Detail
}) {
  const trees = useMemo(() => mangroves(WORLD.plants), [])
  // The water plants keep off the gardens and the lotus pads.
  const keepOut = useMemo(
    () =>
      [...lagoon.gardens, ...lagoon.lotuses.map((l) => ({ ...l, radius: l.radius * 1.5 }))].map(
        (d) => rim(d),
      ),
    [lagoon],
  )
  const outline = useMemo(() => slab(street), [street])
  const cell = useMemo(() => cellOf(street), [street])
  return (
    <>
      <Basin outline={outline} holes={water.basins} />
      <Boardwalks planks={planks} />
      {/* The trees stand in the water; planters and shrubs are the paved street's alone. */}
      <GreenerySpecies plants={trees} detail={detail} />
      <FloatingGardens gardens={lagoon.gardens} detail={detail} />
      <GiantLotus lotuses={lagoon.lotuses} />
      <AquaticFlora street={street} planks={planks} keepOut={keepOut} />
      {cell && <RoamingSampans cell={cell} />}
      <Shops street={street} trades={false} />
      {cell && <StallSampans street={street} planks={planks} cell={cell} />}
    </>
  )
}
