import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { ReactNode } from 'react'
import type { Group } from 'three'
import type { Vendor, Ware } from '../../street/vendors.ts'
import { EYE_GAP, FACE, HEAD } from '../../scene/figure.ts'
import { ARMS, CUTS, GRIP, SHAPES, SIDES, UPRIGHT } from './hawkerAnatomy.ts'

const { ball: BALL, cube: CUBE, torso: TORSO, limb: LIMB } = SHAPES
import { Paint } from '../Paint.tsx'
import { CHROMA } from '../../chroma/gamut.ts'

const V = CHROMA.vendors

function Hawker({ vendor, ware }: { vendor: Vendor; ware?: ReactNode }) {
  const skin = V.skins[vendor.skin]
  const top = V.cloths[vendor.top]
  const hair = vendor.cut === 'cap' ? V.cloths[vendor.apron ?? vendor.top] : V.tresses[vendor.tress]
  return (
    <group scale={vendor.stature}>
      {SIDES.map((side) => {
        const arm = ARMS[vendor.pose](side)
        return (
          <group key={side}>
            <mesh geometry={CUBE} position={[0, side * 0.13, 0.17]} scale={0.2}>
              <Paint color={V.cloths[vendor.bottom]} />
            </mesh>
            <mesh geometry={LIMB} position={arm.at} rotation={arm.turn} scale={[1, arm.length, 1]}>
              <Paint color={top} />
            </mesh>
            <mesh geometry={BALL} position={arm.hand} scale={0.085}>
              <Paint color={skin} skin />
            </mesh>
            <mesh
              geometry={BALL}
              position={[FACE.x, side * EYE_GAP, FACE.z]}
              scale={[0.05, 0.1, 0.11]}
            >
              <Paint color={V.eyeWhite} />
            </mesh>
            <mesh geometry={BALL} position={[FACE.x + 0.045, side * 0.08, FACE.z]} scale={0.024}>
              <Paint color={V.ink} />
            </mesh>
          </group>
        )
      })}
      <mesh geometry={TORSO} position={[0, 0, 0.53]} rotation-x={UPRIGHT} castShadow>
        <Paint color={top} />
      </mesh>
      {vendor.apron && (
        <mesh
          geometry={CUBE}
          position={[0.28, 0, 0.45]}
          rotation-y={-0.16}
          scale={[0.03, 0.38, 0.42]}
        >
          <Paint color={V.cloths[vendor.apron]} />
        </mesh>
      )}
      <mesh geometry={BALL} position={[0, 0, HEAD.height]} scale={HEAD.radii} castShadow>
        <Paint color={skin} skin />
      </mesh>
      {CUTS[vendor.cut].map(([at, radii]) => (
        <mesh key={at.join()} geometry={BALL} position={at} scale={radii}>
          <Paint color={hair} />
        </mesh>
      ))}
      <mesh geometry={CUBE} position={[0.35, 0, 0.98]} scale={[0.02, 0.12, 0.02]}>
        <Paint color={V.ink} />
      </mesh>
      {vendor.pose !== 'idle' && ware && (
        <group position={GRIP.at} scale={GRIP.scale}>
          {ware}
        </group>
      )}
    </group>
  )
}

/**
 * The boat's hawkers: paper-cutout people in Jensen's proportions (figure.ts), each at a spot
 * on the deck facing a bank, swaying as they call out, a ware held out level or arms at the sides.
 * `wares` draws what a hand holds. Boat frame: bow +x, z up from the deck.
 */
export function Crew({ vendors, wares }: { vendors: Vendor[]; wares: (ware: Ware) => ReactNode }) {
  const bodies = useRef<(Group | null)[]>([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    bodies.current.forEach((body, i) => {
      if (!body) return
      body.rotation.z = vendors[i].facing + 0.18 * Math.sin(t * 0.6 + i * 1.3)
    })
  })
  return vendors.map((vendor, i) => (
    <group key={vendor.epithet} position={[vendor.spot[0], vendor.spot[1], 0]}>
      <group
        ref={(body) => {
          bodies.current[i] = body
        }}
      >
        <Hawker vendor={vendor} ware={vendor.holds && wares(vendor.holds)} />
      </group>
    </group>
  ))
}
