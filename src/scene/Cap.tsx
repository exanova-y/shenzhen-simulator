import { HEAD } from './figure.ts'
import { Paint } from './Paint.tsx'

// Cylinders are built along y; the figure's up is z and its face +x.
const UPRIGHT = Math.PI / 2
// Figure metres. A uniform cap: a band round the brow, a crown flaring to a flat
// top wider than the head, and a stiff black peak over the eyes.
const BAND = { rise: 0.24, height: 0.1, radius: 0.4 }
const CROWN = { rise: 0.34, height: 0.12, foot: 0.41, top: 0.47 }
const PEAK = { radius: 0.34, from: 0.2, rise: 0.22, tip: 0.3, thick: 0.02 }
const BLACK = '#121317'
const GOLD = '#d4af37'

/** A peaked security cap, in the head's frame: it bows with the head over a phone. */
export function Cap({ color }: { color: string }) {
  const z = HEAD.height
  return (
    <group>
      <mesh position={[0, 0, z + BAND.rise]} rotation-x={UPRIGHT} castShadow>
        <cylinderGeometry args={[BAND.radius, BAND.radius, BAND.height, 20]} />
        <Paint color={BLACK} />
      </mesh>
      <mesh position={[0, 0, z + CROWN.rise]} rotation-x={UPRIGHT} castShadow>
        <cylinderGeometry args={[CROWN.top, CROWN.foot, CROWN.height, 20]} />
        <Paint color={color} />
      </mesh>
      {/* Half a flat disc in front of the brow, tipped down over the eyes. */}
      <group position={[PEAK.from, 0, z + PEAK.rise]} rotation-y={PEAK.tip}>
        {/* A cylinder's half from θ 0 to π lies at +x, so the peak points forward. */}
        <mesh rotation-x={UPRIGHT}>
          <cylinderGeometry
            args={[PEAK.radius, PEAK.radius, PEAK.thick, 16, 1, false, 0, Math.PI]}
          />
          <Paint color={BLACK} />
        </mesh>
      </group>
      <mesh
        position={[(CROWN.foot + CROWN.top) / 2 + 0.01, 0, z + CROWN.rise]}
        rotation-y={UPRIGHT}
      >
        <circleGeometry args={[0.06, 6]} />
        <Paint color={GOLD} />
      </mesh>
    </group>
  )
}
