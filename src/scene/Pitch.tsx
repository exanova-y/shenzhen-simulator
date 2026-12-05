import { useMemo } from 'react'
import { FLAUTIST } from '../street/flautist.ts'
import { Grandpa } from './Grandpa.tsx'
import { Notes } from './Notes.tsx'
import { Paint } from './Paint.tsx'
import { card, mug, placard } from './alms.ts'

const UPRIGHT = Math.PI / 2
const CARDBOARD = '#b98d56'
const ENAMEL = '#f4f2ec'
const RIM = '#2f5fa8'
const MUG = { radius: 0.09, height: 0.13 }
const COINS: [number, number][] = [
  [0.02, 0.01],
  [-0.03, 0.02],
  [0.01, -0.03],
]

/**
 * The flautist's pitch: a flattened carton to sit on, the old man and his
 * dizi, an enamel mug for coins, a payment code on a stand (nobody in Shenzhen carries
 * change), and a carton flap lettered 笛子独奏《梁祝》, "dizi solo: The Butterfly Lovers".
 * Notes drift up from the flute's end. Street coordinates, z up.
 */
export function Pitch() {
  const sign = useMemo(() => placard(), [])
  const code = useMemo(() => card(), [])
  const enamel = useMemo(() => mug(), [])
  return (
    <group position={[FLAUTIST.at[0], FLAUTIST.at[1], 0]} rotation-z={FLAUTIST.facing}>
      <mesh position={[0.15, 0, 0.01]} receiveShadow>
        <boxGeometry args={[1.15, 0.85, 0.02]} />
        <Paint color={CARDBOARD} />
      </mesh>
      <group position-z={0.02}>
        <Grandpa />
      </group>
      <Notes from={[0.3, -0.85, 1.05]} />

      {/* The enamel mug, red-lettered, with a few coins in it. */}
      <group position={[1.0, 0.32, 0]}>
        <mesh position-z={MUG.height / 2} rotation-x={UPRIGHT} castShadow>
          <cylinderGeometry args={[MUG.radius, MUG.radius * 0.94, MUG.height, 14, 1, true]} />
          <Paint color={ENAMEL} map={enamel} doubleSided />
        </mesh>
        <mesh position-z={MUG.height}>
          <torusGeometry args={[MUG.radius, 0.008, 4, 14]} />
          <Paint color={RIM} />
        </mesh>
        <mesh position-z={0.004}>
          <circleGeometry args={[MUG.radius * 0.94, 14]} />
          <Paint color={ENAMEL} />
        </mesh>
        {COINS.map(([x, y], i) => (
          <mesh key={i} position={[x, y, 0.012 + i * 0.006]} rotation-x={UPRIGHT}>
            <cylinderGeometry args={[0.022, 0.022, 0.005, 10]} />
            <Paint color={i === 1 ? '#d9b24a' : '#c9ccd1'} />
          </mesh>
        ))}
      </group>

      {/* The payment code on a little easel, turned to people passing. */}
      <group position={[1.05, -0.3, 0]} rotation-z={-0.35}>
        <mesh position={[0, 0, 0.17]} rotation={[UPRIGHT, UPRIGHT, 0]} castShadow>
          <planeGeometry args={[0.24, 0.32]} />
          <Paint color="#ffffff" map={code} doubleSided />
        </mesh>
        <mesh position={[-0.06, 0, 0.15]} rotation-y={0.35}>
          <boxGeometry args={[0.01, 0.03, 0.3]} />
          <Paint color="#3a3a40" />
        </mesh>
      </group>

      {/* The lettered flap of carton, propped against his left knee. */}
      <mesh position={[0.75, 0.5, 0.2]} rotation={[UPRIGHT, UPRIGHT + 0.25, 0]} castShadow>
        <planeGeometry args={[0.55, 0.38]} />
        <Paint color="#ffffff" map={sign} doubleSided />
      </mesh>
    </group>
  )
}
