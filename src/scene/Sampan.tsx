import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { ExtrudeGeometry } from 'three'
import type { Group } from 'three'
import type { Boat } from '../street/water.ts'
import { toShape } from './geometry.ts'
import { Jensen } from './Jensen.tsx'
import { Paint } from './Paint.tsx'
import { PIGMENT } from './pigment.ts'

// Plan of the hull, bow towards +x: 4.4 m long, 1.3 m in the beam.
const HULL: [number, number][] = [
  [-2.1, 0],
  [-1.5, 0.6],
  [1.2, 0.65],
  [2.3, 0],
  [1.2, -0.65],
  [-1.5, -0.6],
]
const POSTS: [number, number][] = [
  [-0.8, 0.5],
  [-0.8, -0.5],
  [0.7, 0.5],
  [0.7, -0.5],
]

interface SampanProps {
  boat: Boat
  /** height of the water surface */
  level: number
  /** offsets its motion so the boats do not move in step */
  phase: number
}

/** A small covered wooden boat that bobs and wanders along its heading. */
export function Sampan({ boat, level, phase }: SampanProps) {
  const group = useRef<Group>(null)
  const hull = useMemo(
    () => new ExtrudeGeometry(toShape(HULL), { depth: 0.5, bevelEnabled: false }),
    [],
  )

  useFrame(({ clock }) => {
    if (!group.current) return
    const t = clock.elapsedTime + phase
    const travel = boat.drift * Math.sin(t * 0.12)
    group.current.position.set(
      boat.center[0] + Math.cos(boat.angle) * travel,
      boat.center[1] + Math.sin(boat.angle) * travel,
      level - 0.15 + 0.04 * Math.sin(t * 1.3),
    )
    group.current.rotation.set(0.05 * Math.sin(t * 0.9), 0, boat.angle)
  })

  return (
    <group ref={group}>
      <mesh geometry={hull} castShadow>
        <Paint color={PIGMENT.wood} />
      </mesh>
      <mesh position={[0, 0, 0.52]}>
        <boxGeometry args={[2.6, 0.9, 0.04]} />
        <Paint color="#c9a273" />
      </mesh>
      {POSTS.map(([x, y]) => (
        <mesh key={`${x},${y}`} position={[x, y, 0.95]}>
          <boxGeometry args={[0.07, 0.07, 0.9]} />
          <Paint color={PIGMENT.wood} />
        </mesh>
      ))}
      <mesh position={[-0.05, 0, 1.44]} castShadow>
        <boxGeometry args={[1.9, 1.25, 0.09]} />
        <Paint color={PIGMENT.ochre} />
      </mesh>
      {/* At the bow, forward of the canopy, which is too low to stand under. */}
      {boat.passengers?.includes('jensen') && (
        <group position={[1.4, 0, 0.5]}>
          <Jensen />
        </group>
      )}
    </group>
  )
}
