import { useMemo } from 'react'
import { entrances } from '../street/entrances.ts'
import { frontage } from '../street/storefronts.ts'
import type { Street } from '../street/types.ts'
import { Batch } from './Batch.tsx'
import { Paint } from '../rendering/Paint.tsx'
import { PIGMENT } from '../rendering/pigment.ts'
import { entrance, fittings, storefront } from './shopfront.ts'
import { nameplate, signOf, signTextures } from './signs.ts'

/**
 * Ground floor of every wall that faces pedestrian paving: building entrances,
 * then generic trades. Every fitting is a box, so the whole
 * frontage is one cube drawn in a few batches: one per paint, one per sign.
 */
export function Shops({ street }: { street: Street }) {
  const bays = useMemo(() => frontage(street), [street])
  const doors = useMemo(() => entrances(bays), [bays])
  const fitted = useMemo(() => {
    const plates = new Map([...new Set(doors.values())].map((name) => [name, nameplate(name)]))
    const signs = signTextures()
    const all = fittings()
    bays.forEach((bay, i) => {
      const door = doors.get(i)
      if (door) return entrance(all, bay, plates.get(door)!)
      storefront(all, bay, signs[signOf(i)])
    })
    return all
  }, [bays, doors])
  return (
    <>
      <Batch items={fitted.glazing}>
        <boxGeometry />
        {/* Toon-painted glass in the ink look; reflective glazing in photoreal. */}
        <Paint color={PIGMENT.glass} surface="glass" />
      </Batch>
      <Batch items={fitted.flat}>
        <boxGeometry />
        <Paint color="#ffffff" />
      </Batch>
      <Batch items={fitted.canopies} castShadow>
        <boxGeometry />
        <Paint color={PIGMENT.slate} />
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
