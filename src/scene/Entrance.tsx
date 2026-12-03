import { useMemo } from 'react'
import type { CanvasTexture } from 'three'
import type { Bay } from '../street/frontage.ts'
import { Paint } from './Paint.tsx'
import { PIGMENT } from './pigment.ts'
import { CANOPY_DEPTH, GLASS_HEIGHT, PIER, orientation } from './storefront.ts'

// Metres, in the bay's local frame (see storefront.ts).
const DOOR_WIDTH = 3.6
const DOOR_HEIGHT = 3.0
const PLATE_HEIGHT = 1.8 // taller than a shop sign: the building's name outranks its tenants
const PORTICO_DEPTH = CANOPY_DEPTH + 1.2

/** A building's main door: dark double doors, glazed sides, a large name plate and a deep portico. */
export function Entrance({ bay, plate }: { bay: Bay; plate: CanvasTexture }) {
  const quaternion = useMemo(() => orientation(bay), [bay])
  const plateY = GLASS_HEIGHT + 0.2 + PLATE_HEIGHT / 2
  const side = (bay.width - PIER - DOOR_WIDTH) / 2
  return (
    <group position={[bay.center[0], bay.center[1], 0]} quaternion={quaternion}>
      {side > 0.3 &&
        [-1, 1].map((s) => (
          <mesh key={s} position={[(s * (DOOR_WIDTH + side)) / 2, GLASS_HEIGHT / 2, 0.08]}>
            <boxGeometry args={[side, GLASS_HEIGHT, 0.16]} />
            <Paint color={PIGMENT.glass} />
          </mesh>
        ))}
      {/* Proud of the wall, not recessed: a recess would sit inside the massing and z-fight. */}
      <mesh position={[0, DOOR_HEIGHT / 2, 0.1]}>
        <boxGeometry args={[DOOR_WIDTH, DOOR_HEIGHT, 0.2]} />
        <Paint color={PIGMENT.slate} />
      </mesh>
      <mesh position={[0, plateY, 0.25]}>
        <boxGeometry args={[bay.width - 0.2, PLATE_HEIGHT, 0.5]} />
        {/* Unlit, like the shop signs, so the name reads in shade. */}
        <meshBasicMaterial map={plate} toneMapped={false} />
      </mesh>
      <mesh position={[0, plateY + PLATE_HEIGHT / 2 + 0.2, PORTICO_DEPTH / 2]} castShadow>
        <boxGeometry args={[bay.width + 0.6, 0.3, PORTICO_DEPTH]} />
        <Paint color={PIGMENT.slate} />
      </mesh>
    </group>
  )
}
