import { useMemo } from 'react'
import type { CanvasTexture } from 'three'
import { entrances } from '../street/entrances.ts'
import { frontage } from '../street/frontage.ts'
import type { Bay } from '../street/frontage.ts'
import { lease } from '../street/tenancy.ts'
import type { Street } from '../street/types.ts'
import { Entrance } from './Entrance.tsx'
import { Paint } from './Paint.tsx'
import { PIGMENT } from './pigment.ts'
import { nameplate, signTextures, tenantTextures } from './signs.ts'
import { CANOPY_DEPTH, GLASS_HEIGHT, PIER, SIGN_HEIGHT, orientation } from './storefront.ts'

function Storefront({ bay, sign }: { bay: Bay; sign: CanvasTexture }) {
  const quaternion = useMemo(() => orientation(bay), [bay])
  const signY = GLASS_HEIGHT + 0.15 + SIGN_HEIGHT / 2
  return (
    <group position={[bay.center[0], bay.center[1], 0]} quaternion={quaternion}>
      <mesh position={[0, GLASS_HEIGHT / 2, 0.08]}>
        <boxGeometry args={[bay.width - PIER, GLASS_HEIGHT, 0.16]} />
        <Paint color={PIGMENT.glass} />
      </mesh>
      <mesh position={[0, GLASS_HEIGHT / 2, 0.18]}>
        <boxGeometry args={[1.8, GLASS_HEIGHT - 0.5, 0.06]} />
        <Paint color="#f6ecd2" />
      </mesh>
      <mesh position={[0, signY, 0.2]}>
        <boxGeometry args={[bay.width - 0.2, SIGN_HEIGHT, 0.4]} />
        {/* Unlit so signs stay legible on shaded walls, as backlit boards are. */}
        <meshBasicMaterial map={sign} toneMapped={false} />
      </mesh>
      <mesh position={[0, signY + SIGN_HEIGHT / 2 + 0.2, CANOPY_DEPTH / 2]} castShadow>
        <boxGeometry args={[bay.width, 0.2, CANOPY_DEPTH]} />
        <Paint color={PIGMENT.slate} />
      </mesh>
    </group>
  )
}

/**
 * Ground floor of every wall that faces pedestrian paving: building entrances,
 * named stores, then generic trades.
 */
export function Shops({ street }: { street: Street }) {
  const bays = useMemo(() => frontage(street), [street])
  const leases = useMemo(() => lease(bays), [bays])
  const doors = useMemo(() => entrances(bays, leases), [bays, leases])
  const plates = useMemo(
    () => new Map([...new Set(doors.values())].map((name) => [name, nameplate(name)])),
    [doors],
  )
  const signs = useMemo(() => signTextures(), [])
  const tenants = useMemo(() => tenantTextures(), [])
  return bays.map((bay, i) => {
    const door = doors.get(i)
    if (door) return <Entrance key={i} bay={bay} plate={plates.get(door)!} />
    const tenant = leases.get(i)
    // 5 is coprime with the 12 trades, so neighbours differ and the cycle is long.
    const sign = tenant === undefined ? signs[(i * 5) % signs.length] : tenants[tenant]
    return <Storefront key={i} bay={bay} sign={sign} />
  })
}
