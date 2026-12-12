import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { BoxGeometry, IcosahedronGeometry } from 'three'
import type { Group, Mesh } from 'three'
import { Paint } from '../rendering/Paint.tsx'
import { CHROMA } from '../chroma/gamut.ts'

const Q = CHROMA.quadcopter
// Metres from the body's centre to each motor, along the diagonals.
const REACH = 0.22
const MOTORS: [number, number][] = [
  [REACH, REACH],
  [REACH, -REACH],
  [-REACH, REACH],
  [-REACH, -REACH],
]
// rad/s. Far below a real rotor's speed: at frame rate a true speed strobes into a standstill.
const SPIN = 24
// Shared by every drone on the boat.
const BLADE = new BoxGeometry(0.3, 0.035, 0.008)
const ARM = new BoxGeometry(0.66, 0.035, 0.025)
const BEAD = new IcosahedronGeometry(1, 1)

/**
 * A camera quadcopter about 0.6 m across: a shell with a lens under its nose, two crossed
 * arms, a blade over each motor turning (diagonal pairs counter-rotate, as on the real
 * thing), and port and starboard lights. Origin at the body's centre, nose +x, z up.
 */
export function Quadcopter() {
  const blades = useRef<(Mesh | null)[]>([])
  useFrame(({ clock }) => {
    blades.current.forEach((blade, i) => {
      if (blade) blade.rotation.z = clock.elapsedTime * SPIN * (i === 0 || i === 3 ? 1 : -1) + i
    })
  })
  return (
    <group>
      <mesh scale={[0.13, 0.09, 0.045]} geometry={BEAD} castShadow>
        <Paint color={Q.shell} />
      </mesh>
      <mesh position={[0.1, 0, -0.04]} scale={0.03} geometry={BEAD}>
        <Paint color={Q.lens} />
      </mesh>
      {[Math.PI / 4, -Math.PI / 4].map((turn) => (
        <mesh key={turn} geometry={ARM} rotation-z={turn}>
          <Paint color={Q.arm} />
        </mesh>
      ))}
      {MOTORS.map(([x, y], i) => (
        <mesh
          key={i}
          ref={(blade) => {
            blades.current[i] = blade
          }}
          geometry={BLADE}
          position={[x, y, 0.035]}
        >
          <Paint color={Q.rotor} />
        </mesh>
      ))}
      <mesh position={[-0.12, 0.05, 0.01]} scale={0.018} geometry={BEAD}>
        <Paint color={Q.port} />
      </mesh>
      <mesh position={[-0.12, -0.05, 0.01]} scale={0.018} geometry={BEAD}>
        <Paint color={Q.starboard} />
      </mesh>
    </group>
  )
}

/**
 * A quadcopter flying a slow loop round `at` (boat metres, z above the deck): a hawker's
 * demonstration. `phase` keeps several from moving in step.
 */
export function Hovering({ at, phase }: { at: [number, number, number]; phase: number }) {
  const flight = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!flight.current) return
    const t = clock.elapsedTime * 0.45 + phase
    flight.current.position.set(
      at[0] + 0.35 * Math.cos(t),
      at[1] + 0.35 * Math.sin(t),
      at[2] + 0.08 * Math.sin(t * 3.7),
    )
    // Nose along the loop, banked a little into the turn.
    flight.current.rotation.set(-0.12, 0, t + Math.PI / 2, 'ZYX')
  })
  return (
    <group ref={flight}>
      <Quadcopter />
    </group>
  )
}
