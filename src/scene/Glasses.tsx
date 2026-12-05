import type { Glasses } from '../street/crowdDemographics.ts'
import { Paint } from '../rendering/Paint.tsx'
import { PIGMENT } from '../rendering/pigment.ts'

// A torus lies flat; a quarter turn about y stands it up facing +x.
const UPRIGHT = Math.PI / 2

/**
 * One rim of a pair of glasses, centred on an eye and just in front of it.
 * Round is a ring; square is the same ring cut to four sides and turned to
 * sit level. The eyes touch, so two rims meet at the nose without a bridge.
 */
export function Lens({ shape }: { shape: Glasses }) {
  return shape === 'round' ? (
    <mesh position={[0.045, 0, 0]} rotation-y={UPRIGHT}>
      <torusGeometry args={[0.118, 0.014, 6, 18]} />
      <Paint color={PIGMENT.ink} />
    </mesh>
  ) : (
    <mesh position={[0.045, 0, 0]} rotation={[0, UPRIGHT, Math.PI / 4]}>
      <torusGeometry args={[0.15, 0.014, 5, 4]} />
      <Paint color={PIGMENT.ink} />
    </mesh>
  )
}
