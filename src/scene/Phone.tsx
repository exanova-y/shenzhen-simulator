import { Matrix4, Quaternion, Vector3 } from 'three'
import type { MeshBasicMaterial } from 'three'
import type { Look } from '../street/crowdDemographics.ts'
import { Paint } from '../rendering/Paint.tsx'
import { CHROMA } from '../chroma/gamut.ts'

const INK = CHROMA.phone.body
const SCREEN = CHROMA.phone.screen
// Figure metres. Phones are drawn over twice life size: the mitten hands are 17 cm
// across, and a life-size phone would vanish inside one.
const PHONE = { long: 0.32, wide: 0.16, thick: 0.034 }
// How far along its length the phone's middle is from the hand, which grips its lower end.
const GRIP = 0.1
// The right shoulder (the figure's right is −y), where the default arm hangs from.
const SHOULDER = new Vector3(0, -0.3, 0.68)
const Y = new Vector3(0, 1, 0)

interface Hold {
  /** where the hand is */
  hand: [number, number, number]
  /** where the phone's length (its local x) and its screen (its local z) point */
  length: [number, number, number]
  screen: [number, number, number]
}

const HOLDS: Record<NonNullable<Look['phone']>, Hold> = {
  // Held out below the chin and tipped up towards the bowed face, which is ahead of the body.
  reading: { hand: [0.4, -0.1, 0.66], length: [0.62, 0, 0.78], screen: [-0.78, 0, 0.62] },
  // Pressed to the right ear, upright, screen against the cheek.
  call: { hand: [0.06, -0.47, 0.98], length: [0, 0, 1], screen: [0, 1, 0] },
}

/** An upper arm as a cylinder (built along y) running from the shoulder to the hand. */
function Arm({ hand, color }: { hand: Vector3; color: string }) {
  const along = hand.clone().sub(SHOULDER)
  const middle = SHOULDER.clone().add(hand).multiplyScalar(0.5)
  const turn = new Quaternion().setFromUnitVectors(Y, along.clone().normalize())
  return (
    <mesh position={middle} quaternion={turn}>
      <cylinderGeometry args={[0.075, 0.085, along.length(), 8]} />
      <Paint color={color} />
    </mesh>
  )
}

/**
 * The right arm of someone on their phone, replacing the arm that hangs at
 * their side: reading it held out in front, or on a call with it at the ear.
 * Drawn in the body's frame, like the arms it replaces.
 */
interface PhoneProps {
  use: NonNullable<Look['phone']>
  look: Look
  /** the lit screen, when it is cutting between clips (see Glow.tsx) */
  lit?: MeshBasicMaterial
}

export function Phone({ use, look, lit }: PhoneProps) {
  const { hand, length, screen } = HOLDS[use]
  const at = new Vector3(...hand)
  const x = new Vector3(...length)
  const z = new Vector3(...screen)
  const turn = new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(x, z.clone().cross(x), z),
  )
  return (
    <>
      <Arm hand={at} color={look.top} />
      <mesh position={at}>
        <icosahedronGeometry args={[0.085, 1]} />
        <Paint color={look.skin} skin />
      </mesh>
      {/* The phone lies along x, its screen facing +z, until turned into the hand. */}
      <group position={at} quaternion={turn}>
        <mesh position={[GRIP, 0, 0.04]}>
          <boxGeometry args={[PHONE.long, PHONE.wide, PHONE.thick]} />
          <Paint color={INK} />
        </mesh>
        <mesh position={[GRIP, 0, 0.04 + PHONE.thick / 2 + 0.002]}>
          <planeGeometry args={[PHONE.long * 0.86, PHONE.wide * 0.8]} />
          {lit ? (
            <primitive object={lit} attach="material" />
          ) : (
            <meshBasicMaterial color={SCREEN} toneMapped={false} />
          )}
        </mesh>
      </group>
    </>
  )
}
