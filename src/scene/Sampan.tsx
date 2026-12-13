import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { ExtrudeGeometry } from 'three'
import type { Group } from 'three'
import { HULL, pose } from '../physics/index.ts'
import type { Boat } from '../street/water.ts'
import { Cargo } from './Boats.tsx'
import { toShape } from './geometry.ts'
import { Jensen } from './Jensen.tsx'
import { Paint } from '../rendering/Paint.tsx'
import { PIGMENT } from '../chroma/palette.ts'
import { CHROMA } from '../chroma/gamut.ts'
import { Skiff, useSkiff } from './Skiff.tsx'

const POSTS: [number, number][] = [
  [-0.8, 0.5],
  [-0.8, -0.5],
  [0.7, 0.5],
  [0.7, -0.5],
]

interface SampanProps {
  boat: Boat
  /** which boat it is: offsets its motion so the boats do not move in step */
  index: number
}

/** A small covered wooden boat that bobs and wanders along its heading; stand on
 * its bow or stern and it carries you (scene/ferry.ts). */
export function Sampan({ boat, index }: SampanProps) {
  const group = useRef<Group>(null)
  const jensen = !!boat.passengers?.includes('jensen')
  // Every boat is the modelled skiff; the hull and deck built here stand in while it loads.
  const skiff = useSkiff()
  const hull = useMemo(
    () => new ExtrudeGeometry(toShape(HULL), { depth: 0.5, bevelEnabled: false }),
    [],
  )

  useFrame(({ clock }) => {
    if (!group.current) return
    // The same motion the walker is carried by (physics/deck.ts), so a rider stays on the boards.
    const { at, z, roll } = pose(boat, index, clock.elapsedTime)
    group.current.position.set(at[0], at[1], z)
    group.current.rotation.set(roll, 0, boat.angle)
  })

  return (
    <group ref={group}>
      {skiff ? (
        <Skiff parts={skiff} />
      ) : (
        <>
          <mesh geometry={hull} castShadow>
            <Paint color={PIGMENT.wood} />
          </mesh>
          <mesh position={[0, 0, 0.52]}>
            <boxGeometry args={[2.6, 0.9, 0.04]} />
            <Paint color={CHROMA.sampan.thwart} />
          </mesh>
        </>
      )}
      {POSTS.map(([x, y]) => (
        <mesh key={`${x},${y}`} position={[x, y, 0.95]}>
          <boxGeometry args={[0.07, 0.07, 0.9]} />
          <Paint color={PIGMENT.wood} />
        </mesh>
      ))}
      <mesh position={[-0.05, 0, 1.44]} castShadow>
        <boxGeometry args={[1.9, 1.25, 0.09]} />
        {/* An amber glass roof in the ink look: whoever is aboard shows from above. */}
        <Paint color={PIGMENT.ochre} glazed />
      </mesh>
      {/* At the bow, forward of the canopy, which is too low to stand under. */}
      {jensen && (
        <>
          <group position={[1.4, 0, 0.5]}>
            <Jensen />
          </group>
          {/* His boat carries what he sells. */}
          <Cargo />
        </>
      )}
    </group>
  )
}
