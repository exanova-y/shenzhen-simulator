import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Mesh } from 'three'
import { board, rackFace } from './hardware.ts'
import { Paint } from '../rendering/Paint.tsx'
import { CHROMA } from '../chroma/gamut.ts'

// Metres, in the boat's frame: bow towards +x, deck at DECK, canopy overhead from x −1 to 0.9.
const DECK = 0.54
const ROOF = 1.49
// Cylinders are built along y; up is z.
const UPRIGHT = Math.PI / 2
const BOAT = CHROMA.boats
const CASE = BOAT.case
const GREEN = BOAT.cardEdge
const RACK = { depth: 0.42, width: 0.62, height: 0.82 }
// The cluster: cabinets side by side under the canopy.
const RACKS = [-0.78, -0.3, 0.18]
const LEDS = [0.28, 0.08, -0.16]

/** A graphics card lying flat: shroud, green edge, and two fans if it is the top of its stack. */
function Card({ z, turn = 0, fans = false }: { z: number; turn?: number; fans?: boolean }) {
  return (
    <group position={[0, 0, z]} rotation-z={turn}>
      <mesh castShadow>
        <boxGeometry args={[0.42, 0.2, 0.06]} />
        <Paint color={BOAT.cardShroud} />
      </mesh>
      {/* A green edge on each long side, so a stack reads as separate cards from either bank. */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0, side * 0.101, 0]}>
          <boxGeometry args={[0.36, 0.012, 0.03]} />
          <Paint color={GREEN} />
        </mesh>
      ))}
      {fans &&
        [-0.1, 0.1].map((x) => (
          <mesh key={x} position={[x, 0, 0.032]} rotation-x={UPRIGHT}>
            <cylinderGeometry args={[0.075, 0.075, 0.012, 12]} />
            <Paint color={BOAT.fan} />
          </mesh>
        ))}
    </group>
  )
}

/** Cards piled `count` high, each a little askew, as stacked by hand. */
function Stack({ at, count, base = DECK }: { at: [number, number]; count: number; base?: number }) {
  return (
    <group position={[at[0], at[1], 0]}>
      {Array.from({ length: count }, (_, i) => (
        <Card
          key={i}
          z={base + 0.03 + i * 0.062}
          turn={((i * 37) % 9) * 0.03 - 0.12}
          fans={i === count - 1}
        />
      ))}
    </group>
  )
}

/**
 * The lake boat's cargo: a three-cabinet compute cluster under the canopy with
 * status lights that flicker, graphics cards stacked at the stern, on the roof
 * and round the bow, and bare circuit boards leaning wherever there is room.
 */
export function Cargo() {
  const textures = useMemo(() => ({ rack: rackFace(), board: board() }), [])
  const leds = useRef<(Mesh | null)[]>([])

  useFrame(({ clock }) => {
    // Each light keeps its own rhythm: steady most of the time, a quick blink now and then.
    leds.current.forEach((led, i) => {
      if (led) led.visible = Math.sin(clock.elapsedTime * (2.1 + (i % 5) * 0.9) + i * 1.7) > -0.55
    })
  })

  return (
    <group>
      {RACKS.map((x, r) => (
        <group key={x} position={[x, 0, DECK + RACK.height / 2]}>
          <mesh castShadow>
            <boxGeometry args={[RACK.depth, RACK.width, RACK.height]} />
            <Paint color={CASE} />
          </mesh>
          {/* The server fronts show on both sides of the boat, to either bank. */}
          {[-1, 1].map((side) => (
            <group key={side} rotation-z={side > 0 ? Math.PI : 0}>
              {/* A plane turned a quarter about x faces −y with its top up. */}
              <mesh position={[0, -RACK.width / 2 - 0.004, 0]} rotation-x={UPRIGHT}>
                <planeGeometry args={[RACK.depth - 0.04, RACK.height - 0.04]} />
                <Paint color={BOAT.rackFace} map={textures.rack} />
              </mesh>
              {LEDS.map((z, k) => (
                <mesh
                  key={z}
                  ref={(mesh) => void (leds.current[r * 6 + (side > 0 ? 3 : 0) + k] = mesh)}
                  position={[0.13, -RACK.width / 2 - 0.012, z]}
                >
                  <boxGeometry args={[0.03, 0.012, 0.022]} />
                  {/* Unlit, so the lights glow in the canopy's shade. */}
                  <meshBasicMaterial
                    color={k === 1 ? BOAT.ledAmber : BOAT.ledGreen}
                    toneMapped={false}
                  />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ))}

      {/* Stern: the bulk of the cards. */}
      <Stack at={[-1.42, 0.2]} count={5} />
      <Stack at={[-1.4, -0.22]} count={4} />
      <Stack at={[-1.82, 0]} count={3} />
      {/* Bow: either side of where he stands, and one at the very point. */}
      <Stack at={[0.82, 0.3]} count={3} />
      <Stack at={[0.86, -0.32]} count={2} />
      <Stack at={[1.95, 0]} count={2} />
      {/* On the canopy, since the deck is full. */}
      <Stack at={[-0.55, 0.3]} count={3} base={ROOF} />
      <Stack at={[0.25, -0.28]} count={2} base={ROOF} />

      {/* Circuit boards: leaning on the cabinets' ends, and a few flat on the roof. */}
      {(
        [
          [
            [-1.06, 0.05, DECK + 0.24],
            [0, -1.25, 0],
          ],
          [
            [-1.1, -0.2, DECK + 0.22],
            [0, -1.15, 0.2],
          ],
          [
            [0.48, 0.12, DECK + 0.24],
            [0, 1.25, 0],
          ],
          [
            [0.52, -0.18, DECK + 0.22],
            [0, 1.15, -0.25],
          ],
          [
            [-0.1, -0.1, ROOF + 0.012],
            [0, 0, 0.3],
          ],
          [
            [-0.02, -0.06, ROOF + 0.03],
            [0, 0, -0.5],
          ],
          [
            [0.55, 0.32, ROOF + 0.012],
            [0, 0, 1.2],
          ],
        ] as [[number, number, number], [number, number, number]][]
      ).map(([position, rotation], i) => (
        <mesh key={i} position={position} rotation={rotation} castShadow>
          <boxGeometry args={[0.5, 0.36, 0.014]} />
          <Paint color={BOAT.boardFace} map={textures.board} />
        </mesh>
      ))}
    </group>
  )
}
