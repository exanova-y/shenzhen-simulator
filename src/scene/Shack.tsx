import { useMemo } from 'react'
import { ExtrudeGeometry, Matrix4, Shape, Vector3 } from 'three'
import { DOORWAY, shackWalls } from '../physics/index.ts'
import { FITTINGS, SHACK, type Shack as Plot } from '../street/shacks.ts'
import { Paint } from '../rendering/Paint.tsx'
import { PIGMENT } from '../chroma/palette.ts'
import { CHROMA } from '../chroma/gamut.ts'
import { notice, shackSign } from './placard.ts'
import { corrugated, planks } from './salvage.ts'
import { Stock } from './Stock.tsx'

const { width: W, depth: D, wall: T, eaves, ridge, door, lintel, floor } = SHACK
const OVERHANG = 0.2
const PITCH = Math.atan2(ridge - eaves, D)
// Plane geometry faces +z; a quarter turn about x turns it to face −y, upright.
const UPRIGHT = Math.PI / 2
const SWING = -1.9 // rad: the door stands open, swung out past square

/** A side wall: the lean-to's slope makes it a trapezoid, tall at the front (−y). */
function gable(): ExtrudeGeometry {
  const shape = new Shape()
  shape.moveTo(-D / 2, 0)
  shape.lineTo(D / 2, 0)
  shape.lineTo(D / 2, eaves)
  shape.lineTo(-D / 2, ridge)
  shape.closePath()
  const geometry = new ExtrudeGeometry(shape, { depth: T, bevelEnabled: false })
  // The shape is drawn in (y, z) and extruded along x.
  geometry.applyMatrix4(
    new Matrix4().makeBasis(new Vector3(0, 1, 0), new Vector3(0, 0, 1), new Vector3(1, 0, 0)),
  )
  geometry.translate(-T / 2, 0, 0)
  return geometry
}

function Tin({ at, size }: { at: [number, number, number]; size: [number, number, number] }) {
  return (
    <mesh position={at} castShadow receiveShadow>
      <boxGeometry args={size} />
      <Paint color={CHROMA.shack.tin} map={corrugated()} />
    </mesh>
  )
}

/** One rooftop shack: tin walls and lean-to roof, an open door, a sign, boards for a floor, and its stock. */
function Shack({ plot, index }: { plot: Plot; index: number }) {
  const side = useMemo(() => gable(), [])
  const front = shackWalls().slice(3)
  const slope = D / Math.cos(PITCH) + OVERHANG * 2
  return (
    <group position={[plot.centre[0], plot.centre[1], plot.deck]} rotation-z={plot.angle}>
      <Tin at={[0, D / 2 - T / 2, eaves / 2]} size={[W, T, eaves]} />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={side} position-x={s * (W / 2 - T / 2)} castShadow receiveShadow>
          <Paint color={CHROMA.shack.tin} map={corrugated()} />
        </mesh>
      ))}
      {/* The front reaches the high edge of the roof; above the door, a tin lintel. */}
      {front.map(([x, y, w], k) => (
        <Tin key={k} at={[x, y, ridge / 2]} size={[w, T, ridge]} />
      ))}
      <Tin at={[DOORWAY, -D / 2 + T / 2, (lintel + ridge) / 2]} size={[door, T, ridge - lintel]} />
      <mesh
        position={[0, 0, (eaves + ridge) / 2 + 0.03]}
        rotation-x={-PITCH}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[W + OVERHANG * 2, slope, 0.05]} />
        <Paint color={CHROMA.shack.tin} map={corrugated()} />
      </mesh>
      <mesh position-z={floor / 2}>
        <boxGeometry args={[W - T * 2, D - T * 2, floor]} />
        <Paint color={CHROMA.shack.floor} map={planks()} />
      </mesh>
      {/* The door, hinged at its outer jamb and swung open; the notice is taped to its face. */}
      <group position={[DOORWAY - door / 2, -D / 2, 0]} rotation-z={SWING}>
        <Tin at={[door / 2, -0.02, lintel / 2]} size={[door - 0.04, 0.04, lintel - 0.04]} />
        <mesh position={[door / 2, 0.005, lintel * 0.62]} rotation={[UPRIGHT, Math.PI, 0]}>
          <planeGeometry args={[0.42, 0.56]} />
          <Paint color={CHROMA.shack.notice} map={notice(index)} />
        </mesh>
      </group>
      <mesh position={[0, -D / 2 - 0.01, lintel + (ridge - lintel) / 2]} rotation-x={UPRIGHT}>
        <planeGeometry args={[W * 0.8, (W * 0.8) / 4]} />
        <Paint color={CHROMA.shack.sign} map={shackSign(index)} />
      </mesh>
      {/* A bare bulb on its flex, lit: the room has no window. */}
      <mesh position={[0, 0, eaves - 0.25]}>
        <boxGeometry args={[0.01, 0.01, 0.5]} />
        <Paint color={PIGMENT.ink} />
      </mesh>
      <mesh position={[0, 0, eaves - 0.55]}>
        <sphereGeometry args={[0.07, 10, 8]} />
        <meshBasicMaterial color={CHROMA.shack.lamp} toneMapped={false} />
      </mesh>
      {/* The shelving is drawn with its stock; the bench and crates are solid blocks. */}
      {FITTINGS.filter((f) => f.kind !== 'shelf').map(({ kind, at, size: [w, d, h] }, k) => (
        <mesh key={k} position={[at[0], at[1], floor + h / 2]} castShadow>
          <boxGeometry args={[w, d, h]} />
          <Paint color={kind === 'crate' ? PIGMENT.ochre : PIGMENT.wood} />
        </mesh>
      ))}
    </group>
  )
}

/** The five rooftop shacks of old electronics, each open to walk into. */
export function Shacks({ shacks }: { shacks: Plot[] }) {
  return (
    <>
      {shacks.map((plot, i) => (
        <Shack key={i} plot={plot} index={i} />
      ))}
      <Stock shacks={shacks} />
    </>
  )
}
