import type { Look } from '../street/crowdDemographics.ts'
import { Paint } from '../rendering/Paint.tsx'
import { CHROMA } from '../chroma/gamut.ts'

// The riding pose for Cutout, kept apart so the shared figure stays small. Legs are drawn
// with the seat-bones at the origin; arms in the upper-body frame, lowered as for sitting.

const INK = CHROMA.astride.ink
const UPRIGHT = Math.PI / 2
const SIDES = [-1, 1]

// Thighs level to the knee, shins down to a floorboard
// about 0.45 m below the saddle, arms reaching forward and down to the grips.
const REACH = { x: 0.54, z: 0.16, length: 0.56 }

export function Astride({ look }: { look: Look }) {
  return SIDES.map((side) => (
    <group key={side}>
      <mesh position={[0.2, side * 0.13, 0.1]}>
        <boxGeometry args={[0.44, 0.2, 0.2]} />
        <Paint color={look.bottom} />
      </mesh>
      <mesh position={[0.33, side * 0.13, -0.17]}>
        <boxGeometry args={[0.18, 0.18, 0.46]} />
        <Paint color={look.bottom} />
      </mesh>
      <mesh position={[0.38, side * 0.13, -0.4]} scale={[0.17, 0.12, 0.05]}>
        <icosahedronGeometry args={[1, 1]} />
        <Paint color={INK} />
      </mesh>
    </group>
  ))
}

export function Reach({ look, side }: { look: Look; side: number }) {
  return (
    <group>
      {/* Laid along +x, then pitched down onto the line from shoulder to grip. */}
      <mesh
        position={[REACH.x / 2, side * 0.315, 0.72 - REACH.z / 2]}
        rotation={[0, Math.atan2(REACH.z, REACH.x), -UPRIGHT]}
      >
        <cylinderGeometry args={[0.075, 0.085, REACH.length, 8]} />
        <Paint color={look.top} />
      </mesh>
      <mesh position={[REACH.x, side * 0.3, 0.72 - REACH.z]}>
        <icosahedronGeometry args={[0.085, 1]} />
        <Paint color={look.skin} skin />
      </mesh>
    </group>
  )
}
