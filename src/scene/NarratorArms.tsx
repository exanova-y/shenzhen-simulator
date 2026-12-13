import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Group, Vector3 } from 'three'
import { Paint } from '../rendering/Paint.tsx'
import { CHROMA } from '../chroma/gamut.ts'
import { audience, saying } from '../street/guzeyAudience.ts'
import { gestures, pose as posed, type Pose } from './gesticulation.ts'

const COLOUR = CHROMA.narrator
const SIDES = [-1, 1] as const
// In the camera's own frame (x right, y up, −z ahead), metres. The elbows sit
// below the bottom of the picture, so only forearms and hands come into view;
// the hands stay past the camera's near plane (0.2 m).
const ELBOW = { x: 0.26, y: -0.62, z: -0.2 }
const WRIST = { x: 0.16, y: -0.16, z: -0.48 }
const FOREARM = { radius: 0.045, cuff: 0.05 }
const HAND = 0.05 // m, the radius of a hand
const DOWN = 0.5 // metres below its place a hand hides when the arms are down

const along = new Vector3()
const UP = new Vector3(0, 1, 0)
const at = new Vector3()
const reach = new Vector3()

/** Where a wrist is in `pose` (gesticulation.ts), for the hand on `side`: both hands shift together. */
function wrist(side: -1 | 1, pose: Pose, out: Vector3): Vector3 {
  return out.set(side * WRIST.x + pose.right, WRIST.y + pose.high, WRIST.z)
}

/**
 * The walker's own forearms and hands, up in front of the eye while they say
 * their piece to Alexey: one move a phrase, still between (gesticulation.ts),
 * out of sight otherwise. Follows the camera every frame; the walker has no other body.
 */
export function NarratorArms() {
  const rig = useRef<Group>(null)
  const forearms = useRef<(Group | null)[]>([])
  const hands = useRef<(Group | null)[]>([])
  // The moves of the line being said, laid out once per line.
  const runs = useRef<{ id: number; seconds: number; runs: ReturnType<typeof gestures> } | null>(
    null,
  )

  useFrame(({ camera, clock }) => {
    const group = rig.current
    const speech = audience.speech
    if (!group) return
    const now = clock.elapsedTime
    group.visible = !!speech && audience.beamTime(now) === null
    if (!speech || !group.visible) return
    if (runs.current?.id !== speech.id) {
      const seconds = saying(speech.text)
      runs.current = { id: speech.id, seconds, runs: gestures(speech.text, seconds) }
    }
    const pose = posed(runs.current.runs, runs.current.seconds, now - speech.at)
    const { up } = pose
    group.visible = up > 0.01
    if (!group.visible) return
    group.position.copy(camera.position)
    group.quaternion.copy(camera.quaternion)
    SIDES.forEach((side, i) => {
      const forearm = forearms.current[i]
      const hand = hands.current[i]
      if (!forearm || !hand) return
      wrist(side, pose, at)
      at.y -= (1 - up) * DOWN
      const elbow = along.set(side * ELBOW.x, ELBOW.y, ELBOW.z)
      // The forearm is a unit cylinder along y, stretched from elbow to wrist.
      reach.copy(at).sub(elbow)
      forearm.position.copy(elbow).addScaledVector(reach, 0.5)
      forearm.scale.set(1, reach.length(), 1)
      forearm.quaternion.setFromUnitVectors(UP, reach.normalize())
      hand.position.copy(at)
    })
    // After the walk has moved the camera this frame (systems run at 0), before it is drawn (1).
  }, 0.5)

  return (
    <group ref={rig} visible={false}>
      {SIDES.map((side, i) => (
        <group key={side}>
          <group
            ref={(group) => {
              forearms.current[i] = group
            }}
          >
            <mesh>
              <cylinderGeometry args={[FOREARM.radius, FOREARM.radius * 1.15, 1, 10]} />
              <Paint color={COLOUR.sleeve} />
            </mesh>
            <mesh position-y={0.45}>
              <cylinderGeometry args={[FOREARM.cuff, FOREARM.cuff, 0.08, 10]} />
              <Paint color={COLOUR.cuff} />
            </mesh>
          </group>
          <group
            ref={(group) => {
              hands.current[i] = group
            }}
          >
            {/* A plain ball for a hand. */}
            <mesh position-y={0.04}>
              <sphereGeometry args={[HAND, 16, 12]} />
              <Paint color={COLOUR.skin} skin />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  )
}
