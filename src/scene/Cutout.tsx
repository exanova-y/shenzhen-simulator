import { Suspense, useRef } from 'react'
import type { ReactNode } from 'react'
import type { Group } from 'three'
import type { Look } from '../street/looks.ts'
import type { Speaker } from '../street/dialogue.ts'
import { Expression } from './Expression.tsx'
import { Drape } from './Drape.tsx'
import { Eyes } from './Eyes.tsx'
import { Gaze } from './Gaze.tsx'
import { FACE, HEAD } from './figure.ts'
import { Hair } from './Hair.tsx'
import { Near } from './Near.tsx'
import { Paint } from './Paint.tsx'
import { Speech } from './Speech.tsx'

const INK = '#15161a'
// Cylinders are built along y; the scene's up axis is z.
const UPRIGHT = Math.PI / 2
const SIDES = [-1, 1]
// Hair is modelled on a unit skull; a touch larger than the head keeps it from sinking in.
const HAIR_FIT = 1.04
const SEAT_DROP = 0.24
// Figure metres: where a speech bubble's pointer ends, a hand's width above the hair.
const BUBBLE = 1.75
// Metres. Further off than this a face is a few pixels, not worth its dozen draw calls.
const FACE_RANGE = 70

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
  /** a part in the lakeside conversation: bubbles over the head, a moving mouth */
  speaker?: Speaker
  /** clock time until which they look at the viewer, e.g. after being bumped */
  heed?: () => number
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

export function Cutout({ look, seated = false, speaker, heed, children }: CutoutProps) {
  const head = useRef<Group>(null)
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
        {/* Head, hair and face turn together; long hair below the jaw follows through Drape. */}
        <Gaze
          pivot={head}
          heed={heed}
          mode={look.tracks ? 'track' : look.glances ? 'glance' : undefined}
        >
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
          <Near range={FACE_RANGE} position={[FACE.x, 0, FACE.z]}>
            <Eyes look={look} />
            <Expression look={look} speaker={speaker} />
          </Near>
        </Gaze>
        {look.hairFall ? <Drape fall={look.hairFall} color={look.hairColor} head={head} /> : null}
        {speaker && <Speech speaker={speaker} height={BUBBLE} />}
        {children}
      </group>
    </group>
  )
}
