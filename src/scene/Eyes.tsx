import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Vector3 } from 'three'
import type { Group, Mesh } from 'three'
import type { Look } from '../street/crowdDemographics.ts'
import { EYE_GAP } from './figure.ts'
import { Lens } from './Glasses.tsx'
import { Paint } from '../rendering/Paint.tsx'
import { PIGMENT } from '../chroma/palette.ts'
import { CHROMA } from '../chroma/gamut.ts'

const SIDES = [-1, 1]
// How far a pupil can slide from the middle of its eye, sideways and up.
const TRAVEL = { y: 0.07, z: 0.075 }
const scratch = new Vector3()

/**
 * The cutout's eyes: two white ovals that touch, a dot in each, and glasses
 * if worn. Placed at the middle of the face, looking along +x. A watchful
 * person's pupils follow the camera; everyone else is slightly cross-eyed.
 */
export function Eyes({ look }: { look: Look }) {
  const face = useRef<Group>(null)
  const pupils = useRef<(Mesh | null)[]>([])

  useFrame(({ camera }) => {
    if (!look.watchful || !face.current) return
    // Where the camera is, as the face sees it.
    const gaze = face.current.worldToLocal(scratch.copy(camera.position)).normalize()
    // Behind the head the eyes cannot follow, so they strain to that side.
    const strain = gaze.x < 0 ? 1 / Math.max(Math.hypot(gaze.y, gaze.z), 1e-3) : 1
    pupils.current.forEach((pupil) => {
      if (!pupil) return
      pupil.position.y = gaze.y * strain * TRAVEL.y
      pupil.position.z = gaze.z * strain * TRAVEL.z
    })
  })

  return (
    <group ref={face}>
      {SIDES.map((side, i) => (
        <group key={side} position={[0, side * EYE_GAP, 0]}>
          <mesh scale={[0.05, 0.11, 0.12]}>
            <icosahedronGeometry args={[1, 2]} />
            <Paint color={CHROMA.eyes.white} />
          </mesh>
          <mesh
            ref={(mesh) => {
              pupils.current[i] = mesh
            }}
            position={[0.045, -side * 0.03, 0]}
          >
            <icosahedronGeometry args={[0.02, 1]} />
            <Paint color={PIGMENT.ink} />
          </mesh>
          {look.glasses && <Lens shape={look.glasses} />}
        </group>
      ))}
    </group>
  )
}
