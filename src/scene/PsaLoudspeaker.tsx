import { useMemo } from 'react'
import type { Post } from '../street/psa.ts'
import { Paint } from '../rendering/Paint.tsx'
import { ASPECT, proclamation } from './psaSlogan.ts'
import { CHROMA } from '../chroma/gamut.ts'

const STEEL = CHROMA.psaLoudspeaker.steel
const HORN = CHROMA.psaLoudspeaker.horn
const FRAME = CHROMA.psaLoudspeaker.frame
const BOARD = { width: 1.2, bottom: 0.9 } // metres
const POLE = { across: 0.95, height: 4.4 }
const HORNS = 4.15 // metres up the pole
const TALL = BOARD.width * ASPECT
// The plane is drawn in x–y facing +z; these turn it to stand upright facing +x or −x.
const FRONT: [number, number, number] = [0, Math.PI / 2, Math.PI / 2]
const BACK: [number, number, number] = [0, -Math.PI / 2, -Math.PI / 2]

/**
 * The civic post on the lake shore: a red board on two legs, read from both
 * ways along the mall, and a pole beside it carrying two horn loudspeakers,
 * one pointing each way. The announcement they play is in `broadcast.ts`.
 */
export function PsaLoudspeaker({ post }: { post: Post }) {
  const face = useMemo(() => proclamation(), [])
  const middle = BOARD.bottom + TALL / 2
  return (
    <group position={[post.at[0], post.at[1], 0]} rotation-z={post.facing}>
      <mesh position={[0, 0, middle]} castShadow>
        <boxGeometry args={[0.06, BOARD.width + 0.08, TALL + 0.08]} />
        <Paint color={FRAME} />
      </mesh>
      {[
        { x: 0.032, rotation: FRONT },
        { x: -0.032, rotation: BACK },
      ].map(({ x, rotation }) => (
        <mesh key={x} position={[x, 0, middle]} rotation={rotation}>
          <planeGeometry args={[BOARD.width, TALL]} />
          <Paint color={CHROMA.psaLoudspeaker.faceTint} map={face} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[0, side * (BOARD.width / 2 + 0.06), (middle + TALL / 2) / 2]}
          rotation-x={Math.PI / 2}
        >
          <cylinderGeometry args={[0.035, 0.035, middle + TALL / 2, 8]} />
          <Paint color={STEEL} />
        </mesh>
      ))}
      <mesh position={[0, POLE.across, POLE.height / 2]} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.05, 0.07, POLE.height, 10]} />
        <Paint color={STEEL} />
      </mesh>
      {[-1, 1].map((side) => (
        // A cylinder's axis is y, wide end up; turned a quarter about z, it points out along ±x.
        <mesh
          key={side}
          position={[side * 0.24, POLE.across, HORNS]}
          rotation-z={-side * (Math.PI / 2)}
        >
          <cylinderGeometry args={[0.2, 0.06, 0.42, 16, 1, true]} />
          <Paint color={HORN} doubleSided />
        </mesh>
      ))}
    </group>
  )
}
