import { useMemo } from 'react'
import { entrances } from '../street/entrances.ts'
import { bays as frontage } from '../street/world.ts'
import type { Street } from '../street/types.ts'
import { Batch } from './Batch.tsx'
import { Paint } from '../rendering/Paint.tsx'
import { PIGMENT } from '../chroma/palette.ts'
import { CHROMA } from '../chroma/gamut.ts'
import { entrance, fittings, storefront } from './shopfront.ts'
import { nameplate, signOf, signTextures } from './signs.ts'

/**
 * Ground floor of every wall that faces pedestrian paving: building entrances,
 * then generic trades. Every fitting is a box, so the whole
 * frontage is one cube drawn in a few batches: one per paint, one per sign.
 * Without `trades`, the entrances only: the flooded street's shops are sampans
 * at their walls instead (StallSampans.tsx).
 */
export function Shops({ street, trades = true }: { street: Street; trades?: boolean }) {
  const bays = useMemo(() => frontage(street), [street])
  const doors = useMemo(() => entrances(bays), [bays])
  const fitted = useMemo(() => {
    const plates = new Map([...new Set(doors.values())].map((name) => [name, nameplate(name)]))
    const signs = signTextures()
    const all = fittings()
    bays.forEach((bay, i) => {
      const door = doors.get(i)
      if (door) return entrance(all, bay, plates.get(door)!)
      if (trades) storefront(all, bay, signs[signOf(i)])
    })
    return all
  }, [bays, doors, trades])
  return (
    <>
      <Batch items={fitted.glazing}>
        <boxGeometry />
        {/* Toon-painted glass in the ink look; reflective glazing in v2. */}
        <Paint color={PIGMENT.glass} surface="glass" />
      </Batch>
      <Batch items={fitted.flat}>
        <boxGeometry />
        <Paint color={CHROMA.shops.flat} />
      </Batch>
      <Batch items={fitted.canopies} castShadow>
        <boxGeometry />
        {/* Smoked glass awnings in the ink look: the sign boards and wall above show through. */}
        <Paint color={PIGMENT.slate} glazed />
      </Batch>
      {[...fitted.boards].map(([text, boards]) => (
        <Batch key={text.uuid} items={boards}>
          <boxGeometry />
          {/* Unlit so signs stay legible on shaded walls, as backlit boards are. */}
          <meshBasicMaterial map={text} toneMapped={false} />
        </Batch>
      ))}
    </>
  )
}
