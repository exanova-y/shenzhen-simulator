import { useFrame } from '@react-three/fiber'
import { phosphorTrace } from './flotillaCanvases.ts'
import { Paint } from '../rendering/Paint.tsx'
import { CHROMA } from '../chroma/gamut.ts'

const S = CHROMA.benchOscilloscope
// Cylinders are built along y; a knob's shaft points out of the front panel, along x.
const OUTWARD = Math.PI / 2
// Metres: depth, width and height of the case.
const CASE = { depth: 0.36, width: 0.44, height: 0.24 }
const FRONT = CASE.depth / 2
const KNOBS = [0.17, 0.11, 0.05]
// Sweeps per second the trace slides across the screen.
const SWEEP = 0.3

/**
 * A bench oscilloscope (not src/Oscilloscope.tsx, which draws the audio): a pale case with
 * a dark bezel, a green trace running across a graticule screen, and a column of knobs.
 * Origin on the bench under the case's centre, front +x, z up.
 */
export function BenchOscilloscope() {
  // Every scope shares the texture, so each sets the same offset: no drift between them.
  useFrame(({ clock }) => {
    phosphorTrace().offset.x = (clock.elapsedTime * SWEEP) % 1
  })
  return (
    <group>
      <mesh position={[0, 0, CASE.height / 2]} castShadow>
        <boxGeometry args={[CASE.depth, CASE.width, CASE.height]} />
        <Paint color={S.case} />
      </mesh>
      <mesh position={[FRONT + 0.005, 0.06, 0.13]}>
        <boxGeometry args={[0.01, 0.27, 0.19]} />
        <Paint color={S.bezel} />
      </mesh>
      {/* The plane faces +z; stood up to face −y, then turned a quarter to face +x, top up. */}
      <group position={[FRONT + 0.011, 0.06, 0.13]} rotation-z={OUTWARD}>
        <mesh rotation-x={OUTWARD}>
          <planeGeometry args={[0.23, 0.16]} />
          <Paint color={S.screen} map={phosphorTrace()} />
        </mesh>
      </group>
      {KNOBS.map((z) => (
        <mesh key={z} position={[FRONT + 0.015, -0.15, z + 0.02]} rotation-z={OUTWARD}>
          <cylinderGeometry args={[0.022, 0.024, 0.03, 10]} />
          <Paint color={S.knob} />
        </mesh>
      ))}
    </group>
  )
}
