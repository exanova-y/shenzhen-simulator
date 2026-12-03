import { Suspense } from 'react'
import type { ReactNode } from 'react'
import type { Look } from '../street/looks.ts'
import { Eyes } from './Eyes.tsx'
import { Hair } from './Hair.tsx'
import { Paint } from './Paint.tsx'

const INK = '#15161a'
// Cylinders are built along y; the scene's up axis is z.
const UPRIGHT = Math.PI / 2
const SIDES = [-1, 1]
const HEAD = { height: 1.16, radii: [0.36, 0.42, 0.38] as [number, number, number] }
// Hair is modelled on a unit skull; a touch larger than the head keeps it from sinking in.
const HAIR_FIT = 1.04
const SEAT_DROP = 0.24

/**
 * Hair that hangs past the jaw: a flattened ball behind the head, from the
 * crown down `fall` below the chin. The hair models stop at the jaw, so
 * longer hair is added here rather than by stretching them.
 */
function HairFall({ fall, color }: { fall: number; color: string }) {
  const top = HEAD.height + 0.22
  const bottom = HEAD.height - HEAD.radii[2] - fall
  return (
    <mesh
      position={[-0.2, 0, (top + bottom) / 2]}
      scale={[0.2, HEAD.radii[1] * 0.95, (top - bottom) / 2]}
      castShadow
    >
      <icosahedronGeometry args={[1, 3]} />
      <Paint color={color} />
    </mesh>
  )
}

/**
 * A paper-cutout cartoon person: head as big as the body, eyes that touch,
 * mitten hands, no knees. The hair is a model stretched over the ball head.
 * About 1.6 m tall at stature 1, standing at the origin, facing +x, z up.
 * Children are drawn in the figure's own frame: things worn or carried.
 */
interface CutoutProps {
  look: Look
  /** sitting on the ground, legs straight out in front */
  seated?: boolean
  children?: ReactNode
}

function Legs({ look, seated }: { look: Look; seated: boolean }) {
  return SIDES.map((side) => (
    <group key={side}>
      <mesh
        position={seated ? [0.6, side * 0.13, 0.1] : [0.05, side * 0.13, 0.04]}
        scale={seated ? [0.05, 0.12, 0.15] : [0.17, 0.12, 0.05]}
      >
        <icosahedronGeometry args={[1, 1]} />
        <Paint color={INK} />
      </mesh>
      <mesh position={seated ? [0.33, side * 0.13, 0.1] : [0, side * 0.13, 0.17]}>
        <boxGeometry args={seated ? [0.5, 0.2, 0.2] : [0.2, 0.2, 0.2]} />
        <Paint color={look.bottom} />
      </mesh>
    </group>
  ))
}

export function Cutout({ look, seated = false, children }: CutoutProps) {
  return (
    <group scale={look.stature}>
      <Legs look={look} seated={seated} />
      {/* Sitting lowers everything above the legs by their height. */}
      <group position-z={seated ? -SEAT_DROP : 0}>
        {SIDES.map((side) => (
          <group key={side}>
            <mesh position={[0, side * 0.33, 0.55]} rotation-x={UPRIGHT + side * 0.25}>
              <cylinderGeometry args={[0.075, 0.085, 0.36, 8]} />
              <Paint color={look.top} />
            </mesh>
            <mesh position={[0, side * 0.39, 0.36]}>
              <icosahedronGeometry args={[0.085, 1]} />
              <Paint color={look.skin} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0, 0.53]} rotation-x={UPRIGHT} castShadow>
          <cylinderGeometry args={[0.24, 0.33, 0.56, 12]} />
          <Paint color={look.top} />
        </mesh>
        <mesh position={[0, 0, HEAD.height]} scale={HEAD.radii} castShadow>
          <icosahedronGeometry args={[1, 3]} />
          <Paint color={look.skin} />
        </mesh>
        <group
          position={[0, 0, HEAD.height]}
          scale={HEAD.radii.map((r) => r * HAIR_FIT) as [number, number, number]}
        >
          <Suspense fallback={null}>
            <Hair style={look.hair} color={look.hairColor} />
          </Suspense>
        </group>
        {look.hairFall ? <HairFall fall={look.hairFall} color={look.hairColor} /> : null}
        <group position={[0.33, 0, 1.2]}>
          <Eyes look={look} />
        </group>
        <mesh position={[0.345, 0, 0.98]}>
          <boxGeometry args={[0.02, 0.12, 0.018]} />
          <Paint color={INK} />
        </mesh>
        {children}
      </group>
    </group>
  )
}
