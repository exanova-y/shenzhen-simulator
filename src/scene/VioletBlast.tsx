import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import {
  DoubleSide,
  Quaternion,
  Vector3,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
} from 'three'
import { audience } from '../street/guzeyAudience.ts'
import {
  blastLight,
  blastOpacity,
  GLARE_START,
  glareHeight,
  BLAST_END,
  riseAt,
  WIDTH,
} from './blastLight.ts'
import { PrismaticRings } from './PrismaticRings.tsx'
import { SoilBurst } from './SoilBurst.tsx'

const look = new Vector3()
const basis = new Quaternion()

export function VioletBlast() {
  const light = useMemo(() => blastLight(), [])
  const root = useRef<Group>(null)
  const face = useRef<Group>(null)
  const star = useRef<Mesh>(null)
  const glow = useRef<MeshBasicMaterial>(null)
  useFrame(({ camera, clock }) => {
    const t = audience.beamTime(clock.elapsedTime) ?? -1
    const group = root.current
    if (!group || !face.current || !glow.current || !star.current) return
    group.visible = t >= 0 && t < BLAST_END
    if (!group.visible) return
    // Only the optical effects turn with the eye. The thrown soil stays in street coordinates.
    group.getWorldQuaternion(basis)
    camera.getWorldDirection(look).applyQuaternion(basis.invert())
    face.current.rotation.z = Math.atan2(-look.x, look.y)
    const age = t - GLARE_START
    star.current.visible = age >= 0
    if (!star.current.visible) return
    star.current.scale.set(WIDTH * (0.55 + 0.45 * riseAt(age)), glareHeight(age), 1)
    glow.current.opacity = blastOpacity(t)
  }, 0.6)
  return (
    <group ref={root} visible={false}>
      <SoilBurst />
      <group ref={face}>
        <PrismaticRings />
        <mesh ref={star} geometry={light} rotation-x={Math.PI / 2} userData={{ hairline: true }}>
          <meshBasicMaterial
            ref={glow}
            vertexColors
            transparent
            side={DoubleSide}
            forceSinglePass
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  )
}
