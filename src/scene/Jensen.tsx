import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Vector3 } from 'three'
import type { Group } from 'three'
import { inPeopleLod2, nearestFeet } from '../physics/peopleLod.ts'
import { boresight, torus } from '../physics/index.ts'
import { custody, manifested } from '../street/jensenAwareness.ts'
import { Decoy } from './JensenDecoyCPU.tsx'
import { Articulation } from './FlautistArticulations.tsx'
import { FACE } from './figure.ts'
import { Gaze } from './Gaze.tsx'
import { Jacket } from './JensenJacket.tsx'
import { Nod } from './JensenNod.tsx'
import { Paint } from '../rendering/Paint.tsx'
import { sightOf, toStreet } from './sight.ts'
import { Speech } from './Speech.tsx'
import { CHROMA } from '../chroma/gamut.ts'

const SKIN = CHROMA.jensen.skin
const HAIR = CHROMA.jensen.hair
const INK = CHROMA.jensen.ink

// Cylinders are built along y; the scene's up axis is z.
const UPRIGHT = Math.PI / 2
const EYES = [-0.11, 0.11]
// Where his bubble's pointer ends, just above the swept fringe.
const BUBBLE = 1.85
// Metres. Within this he keeps his eyes on you; it reaches from the boat to the nearer bank.
const WATCH = 15
// Figure metres: the card in his outstretched hand, where a thief would reach for it.
const CARD: [number, number, number] = [0.4, -0.31, 0.84]
const scratch = new Vector3()
// Metres: an upright cylinder round him, wide enough to take in the big head.
const BODY = { height: 1.6, radius: 0.5 }
// Turns the new card makes as it grows in: it arrives spinning, like something conjured.
const SPIN = 2

/** 0 → 1 with an overshoot, so the card swells a little past full size and settles. */
function pop(t: number): number {
  const s = 1.7
  const u = t - 1
  return 1 + (s + 1) * u ** 3 + s * u ** 2
}

/**
 * Jensen Huang as a paper-cutout cartoon: a head as big as the body, eyes
 * that touch, mitten hands. What makes him recognisable is the kit — swept
 * grey hair, rectangular glasses, black leather jacket, a graphics card in
 * hand. About 1.5 m tall, standing at the origin, facing +x, z up. Every so
 * often he says one of his lines (street/jensenMonologue.ts). He watches anyone
 * within 15 m and nods to whoever comes up to him. Aim at him within reach and
 * the card can be swapped for a CPU (street/jensenAwareness.ts); he holds the CPU for a
 * moment, then another card manifests, spinning as it grows, to be taken in turn.
 */
export function Jensen() {
  const figure = useRef<Group>(null)
  const card = useRef<Group>(null)
  useFrame(({ camera, clock }) => {
    if (!card.current || !figure.current) return
    const grown = manifested(custody.situation.robbedAt, clock.elapsedTime)
    card.current.visible = grown > 0
    card.current.scale.setScalar(Math.max(0.001, pop(grown)))
    card.current.rotation.x = (1 - grown) ** 2 * SPIN * Math.PI * 2
    const sight = sightOf(camera)
    const feet = nearestFeet(
      sight.eye,
      toStreet(figure.current.getWorldPosition(scratch)),
      torus.cell,
    )
    const body = { feet, ...BODY }
    custody.jensen(
      inPeopleLod2(sight, body) && Number.isFinite(boresight(sight, body)),
      clock.elapsedTime,
    )
  })
  return (
    <group ref={figure}>
      {[-0.13, 0.13].map((y) => (
        <group key={y}>
          <mesh position={[0.05, y, 0.04]} scale={[0.17, 0.12, 0.05]}>
            <icosahedronGeometry args={[1, 1]} />
            <Paint color={INK} />
          </mesh>
          <mesh position={[0, y, 0.17]}>
            <boxGeometry args={[0.2, 0.2, 0.2]} />
            <Paint color={CHROMA.jensen.shoe} />
          </mesh>
        </group>
      ))}

      <Jacket />
      {/* Left hand, at his side. */}
      <mesh position={[0, 0.39, 0.36]}>
        <icosahedronGeometry args={[0.085, 1]} />
        <Paint color={SKIN} />
      </mesh>

      {/* Right hand, held out, showing the card. */}
      <mesh position={[0.37, -0.31, 0.66]}>
        <icosahedronGeometry args={[0.085, 1]} />
        <Paint color={SKIN} />
      </mesh>
      <group ref={card} position={CARD}>
        <mesh>
          <boxGeometry args={[0.07, 0.42, 0.2]} />
          <Paint color={CHROMA.jensen.cardBoard} />
        </mesh>
        <mesh position={[0.04, 0, 0]}>
          <boxGeometry args={[0.02, 0.36, 0.14]} />
          <Paint color={CHROMA.jensen.cardPlate} />
        </mesh>
        {[-0.09, 0.09].map((y) => (
          <mesh key={y} position={[0.055, y, 0]} rotation-z={UPRIGHT}>
            <cylinderGeometry args={[0.055, 0.055, 0.015, 10]} />
            <Paint color={INK} />
          </mesh>
        ))}
      </group>
      <Decoy position={CARD} />

      {/* The head and all on it: turned to you while you are near, and nodding when you come up. */}
      <Gaze mode="track" range={WATCH}>
        <Nod>
          <mesh position={[0, 0, 1.16]} scale={[0.36, 0.42, 0.38]} castShadow>
            <icosahedronGeometry args={[1, 3]} />
            <Paint color={SKIN} />
          </mesh>
          {/* Hair: a cap over the crown and back, and a fringe swept to one side. */}
          <mesh position={[-0.05, 0, 1.25]} scale={[0.37, 0.435, 0.34]}>
            <icosahedronGeometry args={[1, 3]} />
            <Paint color={HAIR} />
          </mesh>
          <mesh position={[0.2, 0.06, 1.47]} rotation-x={-0.25} scale={[0.2, 0.3, 0.1]}>
            <icosahedronGeometry args={[1, 2]} />
            <Paint color={HAIR} />
          </mesh>

          {EYES.map((y) => (
            <group key={y} position={[0.33, y, 1.2]}>
              <mesh scale={[0.05, 0.11, 0.12]}>
                <icosahedronGeometry args={[1, 2]} />
                <Paint color={CHROMA.jensen.eyeWhite} />
              </mesh>
              <mesh position={[0.045, -Math.sign(y) * 0.03, 0]}>
                <icosahedronGeometry args={[0.02, 1]} />
                <Paint color={INK} />
              </mesh>
              {/* Four-sided torus turned a quarter: a rectangular spectacle frame. */}
              <mesh
                position={[0.04, 0, 0]}
                rotation={[0, UPRIGHT, Math.PI / 4]}
                scale={[1.05, 0.9, 1]}
              >
                <torusGeometry args={[0.15, 0.014, 5, 4]} />
                <Paint color={INK} />
              </mesh>
              <mesh position={[0.02, 0, 0.17]} rotation-x={Math.sign(y) * 0.18}>
                <boxGeometry args={[0.03, 0.15, 0.022]} />
                <Paint color={CHROMA.jensen.brow} />
              </mesh>
            </group>
          ))}
          {/* Articulation works from the point between the eyes; the smile is drawn in figure coordinates. */}
          <group position={[FACE.x, 0, FACE.z]}>
            <Articulation speaker="jensen">
              <group position={[-FACE.x, 0, -FACE.z]}>
                {/* A small, pleased smile. */}
                <mesh position={[0.345, 0, 0.98]}>
                  <boxGeometry args={[0.02, 0.15, 0.018]} />
                  <Paint color={INK} />
                </mesh>
                {[-1, 1].map((side) => (
                  <mesh key={side} position={[0.34, side * 0.085, 0.992]} rotation-x={side * 0.7}>
                    <boxGeometry args={[0.02, 0.05, 0.018]} />
                    <Paint color={INK} />
                  </mesh>
                ))}
              </group>
            </Articulation>
          </group>
        </Nod>
      </Gaze>
      <Speech speaker="jensen" height={BUBBLE} />
    </group>
  )
}
