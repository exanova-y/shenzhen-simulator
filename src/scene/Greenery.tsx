import { Instance, Instances } from '@react-three/drei'
import { useMemo } from 'react'
import { BED, plant } from '../street/planting.ts'
import type { Bed } from '../street/planting.ts'
import type { Point, Street } from '../street/types.ts'
import type { Detail } from './flora.ts'
import { toRibbon } from './geometry.ts'
import { Paint } from './Paint.tsx'
import { PIGMENT } from './pigment.ts'
import { Plants } from './Plants.tsx'
import { TEXTURE } from './textures.ts'

const KERB = 0.35 // granite rim width, metres

function Planter({ bed }: { bed: Bed }) {
  const hedge = bed.kind === 'hedge'
  return (
    <group position={[bed.center[0], bed.center[1], 0]} rotation-z={bed.angle}>
      <mesh position-z={BED.height / 2 - 0.03} castShadow receiveShadow>
        <boxGeometry args={[bed.length, bed.width, BED.height - 0.06]} />
        <Paint color={PIGMENT.granite} />
      </mesh>
      <mesh position-z={BED.height / 2} receiveShadow>
        <boxGeometry args={[bed.length - 2 * KERB, bed.width - 2 * KERB, BED.height]} />
        <Paint color={hedge ? '#c3d68c' : '#a9c97a'} map={TEXTURE.lawn} />
      </mesh>
      {hedge && (
        // Two clipped tiers, like the stepped box hedges in the mall's planters.
        <>
          <mesh position-z={BED.height + 0.45} castShadow>
            <boxGeometry args={[bed.length - 3, bed.width - 1.8, 0.9]} />
            <Paint color="#6f9d58" />
          </mesh>
          <mesh position-z={BED.height + 1.05} castShadow>
            <boxGeometry args={[bed.length - 8, bed.width - 3, 0.5]} />
            <Paint color="#557f4a" />
          </mesh>
        </>
      )}
    </group>
  )
}

function Carpet({ line }: { line: Point[] }) {
  const geometry = useMemo(() => toRibbon(line, 1.5), [line])
  return (
    <mesh geometry={geometry} position-z={BED.height + 0.04}>
      <Paint color="#f06a9c" map={TEXTURE.carpet} />
    </mesh>
  )
}

/** Planters down the mall with flower carpets, hedges and topiary, and the planted species. */
export function Greenery({ street, detail }: { street: Street; detail: Detail }) {
  const { beds, plants, blobs, trunks, carpets } = useMemo(() => plant(street), [street])
  return (
    <>
      {beds.map((bed, i) => (
        <Planter key={i} bed={bed} />
      ))}
      {carpets.map((line, i) => (
        <Carpet key={i} line={line} />
      ))}
      <Plants plants={plants} detail={detail} />
      <Instances limit={blobs.length} castShadow>
        <icosahedronGeometry args={[1, 1]} />
        {/* Plain cel shading: leaves drawn on a ball read as wallpaper, not foliage. */}
        <Paint color="#ffffff" />
        {blobs.map((blob, i) => (
          <Instance key={i} position={blob.position} scale={blob.radius} color={blob.color} />
        ))}
      </Instances>
      <Instances limit={trunks.length} castShadow>
        {/* Cylinders are built along y; the street's up axis is z. */}
        <cylinderGeometry args={[1, 1, 1, 8]} />
        <Paint color={PIGMENT.wood} />
        {trunks.map((trunk, i) => (
          <Instance
            key={i}
            position={[trunk.position[0], trunk.position[1], trunk.height / 2]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[trunk.radius, trunk.height, trunk.radius]}
          />
        ))}
      </Instances>
    </>
  )
}
