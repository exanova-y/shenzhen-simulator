import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Mesh } from 'three'
import { Paint } from '../rendering/Paint.tsx'
import { CHROMA } from '../chroma/gamut.ts'

const L = CHROMA.lithostepper
// Cylinders are built along y; the scene's up axis is z.
const UPRIGHT = Math.PI / 2
// The projection lens: rings stacked down onto the wafer, each narrower than the one above.
// [radius, height, z of its centre], metres.
const LENS: [number, number, number][] = [
  [0.17, 0.12, 0.98],
  [0.15, 0.14, 0.85],
  [0.13, 0.12, 0.72],
  [0.1, 0.08, 0.62],
]
const BEACON = [L.beaconGreen, L.beaconAmber, L.beaconRed]

/**
 * A wafer stepper shrunk to a deck ornament, about 1.3 m tall: a white plinth with a blue
 * stripe, the wafer on its stage, the projection lens as a stack of rings above it, the
 * illuminator box on top running back into the housing, and a signal tower whose lamps
 * take turns. Origin on the deck under the plinth's centre, front +x, z up.
 */
export function Lithostepper() {
  const lamps = useRef<(Mesh | null)[]>([])
  useFrame(({ clock }) => {
    // Mostly green (exposing), now and then amber (aligning), rarely red (a stage fault).
    const t = clock.elapsedTime
    const lit = Math.sin(t * 0.23) > 0.97 ? 2 : Math.sin(t * 0.7) > 0.8 ? 1 : 0
    lamps.current.forEach((lamp, i) => {
      if (lamp) lamp.visible = i === lit
    })
  })
  return (
    <group>
      <mesh position={[0, 0, 0.25]} castShadow>
        <boxGeometry args={[0.9, 0.72, 0.5]} />
        <Paint color={L.shell} />
      </mesh>
      <mesh position={[0, 0, 0.4]}>
        <boxGeometry args={[0.91, 0.73, 0.05]} />
        <Paint color={L.trim} />
      </mesh>
      <mesh position={[-0.27, 0, 0.8]} castShadow>
        <boxGeometry args={[0.36, 0.64, 0.6]} />
        <Paint color={L.housing} />
      </mesh>
      <mesh position={[0.18, 0, 0.51]} rotation-x={UPRIGHT}>
        <cylinderGeometry args={[0.16, 0.16, 0.02, 20]} />
        <Paint color={L.wafer} />
      </mesh>
      {LENS.map(([radius, height, z], i) => (
        <mesh key={z} position={[0.18, 0, z]} rotation-x={UPRIGHT}>
          <cylinderGeometry args={[radius, radius, height, 16]} />
          <Paint color={i % 2 ? L.lensRing : L.lens} />
        </mesh>
      ))}
      <mesh position={[0.02, 0, 1.17]} castShadow>
        <boxGeometry args={[0.62, 0.5, 0.26]} />
        <Paint color={L.housing} />
      </mesh>
      <mesh position={[0.02, 0, 1.17]}>
        <boxGeometry args={[0.63, 0.51, 0.04]} />
        <Paint color={L.trim} />
      </mesh>
      {BEACON.map((color, i) => (
        <mesh
          key={color}
          ref={(lamp) => {
            lamps.current[i] = lamp
          }}
          position={[-0.38, -0.28, 1.14 + i * 0.06]}
          rotation-x={UPRIGHT}
        >
          <cylinderGeometry args={[0.035, 0.035, 0.055, 10]} />
          <Paint color={color} />
        </mesh>
      ))}
    </group>
  )
}
