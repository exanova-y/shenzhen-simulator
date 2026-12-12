import { useMemo } from 'react'
import type { Texture } from 'three'
import { Paint } from '../rendering/Paint.tsx'
import { sky } from './reflection.ts'
import { CHROMA } from '../chroma/gamut.ts'

// Cylinders are built along y; the scene's up axis is z.
const UPRIGHT = Math.PI / 2
const HIDE = CHROMA.jensenJacket.hide
const SEAM = CHROMA.jensenJacket.seam
const METAL = CHROMA.jensenJacket.metal
// The body: a cone 0.56 tall, narrower at the shoulders.
const BODY = { top: 0.24, bottom: 0.33, height: 0.56, rise: 0.53 }
const SLEEVE = { top: 0.075, bottom: 0.085, length: 0.36 }

/**
 * Polished black leather: the one surface in the scene that is not flat cel
 * paint. It is nearly black and mirror-smooth under a clear coat, so what you
 * see on it is light reflected: streaks and a glint that slide as he or you move.
 */
function Hide({ reflection }: { reflection: Texture }) {
  return (
    <meshPhysicalMaterial
      color={HIDE}
      roughness={0.22}
      metalness={0}
      clearcoat={1}
      clearcoatRoughness={0.08}
      envMap={reflection}
      envMapIntensity={1.1}
    />
  )
}

/** One sleeve, with a seam at the cuff. */
function Sleeve({ reflection }: { reflection: Texture }) {
  return (
    <>
      <mesh castShadow>
        <cylinderGeometry args={[SLEEVE.top, SLEEVE.bottom, SLEEVE.length, 16]} />
        <Hide reflection={reflection} />
      </mesh>
      {/* A cuff seam. */}
      <mesh position={[0, -SLEEVE.length / 2 + 0.03, 0]}>
        <cylinderGeometry args={[SLEEVE.bottom + 0.004, SLEEVE.bottom + 0.005, 0.02, 8]} />
        <Paint color={SEAM} />
      </mesh>
    </>
  )
}

/**
 * Jensen's black leather jacket: polished black hide that catches the light,
 * with a biker jacket's fittings: wide lapels, epaulettes with snaps, zips, a
 * belted hem with a buckle. The left arm hangs, the right is held out. Figure
 * frame: front +x, z up.
 */
export function Jacket() {
  const reflection = useMemo(() => sky(), [])
  return (
    <group>
      <group position={[0, 0, BODY.rise]} rotation-x={UPRIGHT}>
        <mesh castShadow>
          {/* More sides than the other cutouts' coats: facets would break the reflection into bars. */}
          <cylinderGeometry args={[BODY.top, BODY.bottom, BODY.height, 28]} />
          <Hide reflection={reflection} />
        </mesh>
      </group>

      {/* Centre zip, and a slanted pocket zip each side. */}
      <mesh position={[0.29, 0, 0.5]}>
        <boxGeometry args={[0.02, 0.025, 0.46]} />
        <Paint color={METAL} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[0.21, side * 0.11, 0.74]} rotation-x={side * 0.5}>
            <boxGeometry args={[0.09, 0.2, 0.07]} />
            <Hide reflection={reflection} />
          </mesh>
          <mesh position={[0.292, side * 0.16, 0.42]} rotation-x={side * 0.45}>
            <boxGeometry args={[0.014, 0.11, 0.014]} />
            <Paint color={METAL} />
          </mesh>
          {/* Epaulette, buttoned down with a snap. */}
          <mesh position={[0, side * 0.2, 0.815]} rotation-x={side * -0.25}>
            <boxGeometry args={[0.1, 0.16, 0.02]} />
            <Hide reflection={reflection} />
          </mesh>
          <mesh position={[0, side * 0.25, 0.815]}>
            <icosahedronGeometry args={[0.018, 1]} />
            <Paint color={METAL} />
          </mesh>
        </group>
      ))}

      {/* Belt at the hem, with its buckle. */}
      <mesh position={[0, 0, 0.28]} rotation-x={UPRIGHT}>
        {/* As many sides as the body, or the two would cut through each other in teeth. */}
        <cylinderGeometry args={[0.334, 0.338, 0.06, 28]} />
        <Paint color={SEAM} />
      </mesh>
      <mesh position={[0.335, 0.07, 0.28]}>
        <boxGeometry args={[0.02, 0.07, 0.05]} />
        <Paint color={METAL} />
      </mesh>

      {/* Left arm at his side. */}
      <group position={[0, 0.33, 0.55]} rotation-x={UPRIGHT + 0.25}>
        <Sleeve reflection={reflection} />
      </group>
      {/* Right arm held out forwards. */}
      <group position={[0.17, -0.31, 0.66]} rotation-z={UPRIGHT}>
        <Sleeve reflection={reflection} />
      </group>
    </group>
  )
}
