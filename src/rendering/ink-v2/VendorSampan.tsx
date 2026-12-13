/*
 * VendorSampan: a large covered sampan of hardware hawkers, moored in the water and bobbing on
 * its own (a sine swell, not the walker's deck physics: nobody boards it). An 11 m hull, a
 * woven-bamboo canopy over the stern, and on the open deck forward seven invented vendors
 * (vendorFigures.tsx) selling drones, bench oscilloscopes, miniature lithography steppers,
 * wire spools and circuit boards (VendorWares.tsx). Layout and looks are data in
 * src/street/vendors.ts; colours in CHROMA.vendorSampan and chroma/flotilla.ts. No
 * Suspense needed: the textures are canvases drawn on first use.
 */
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { ExtrudeGeometry } from 'three'
import type { Group } from 'three'
import { DISPLAYS, HULL_PLAN, VENDORS } from '../../street/vendors.ts'
import type { Point } from '../../street/types.ts'
import { WATER_LEVEL } from '../../street/water.ts'
import { basketWeave } from './flotillaCanvases.ts'
import { toShape } from '../../scene/geometry.ts'
import { Crew } from './vendorFigures.tsx'
import { Stalls, WareModel } from './VendorWares.tsx'
import { Paint } from '../Paint.tsx'
import { CHROMA } from '../../chroma/gamut.ts'

const B = CHROMA.vendorSampan
const { half, beam, deck, keel, canopy } = HULL_PLAN

// The hull in plan, starboard side from the transom round to the bow; port mirrors it.
const STARBOARD: Point[] = [
  [-half, -0.75],
  [-half + 0.35, -beam + 0.08],
  [-3, -beam],
  [1.5, -beam],
  [3.6, -1.05],
  [4.8, -0.6],
  [half, 0],
]
const PLAN: Point[] = [
  ...STARBOARD,
  ...STARBOARD.slice(0, -1)
    .reverse()
    .map(([x, y]): Point => [x, -y]),
]
const DEPTH = deck - keel
// The canopy: a half-cylinder squashed into a low arch, springing from the gunwales.
const ARCH = { length: canopy[1] - canopy[0], middle: (canopy[0] + canopy[1]) / 2, rise: 1.45 }
const RIBS = [0, 1, 2, 3, 4].map((i) => canopy[0] + 0.15 + (i * (ARCH.length - 0.3)) / 4)

/** The woven roof: a vault of split bamboo over the stern half, ribbed with bent poles. */
function Canopy() {
  const weave = useMemo(() => {
    const texture = basketWeave()
    texture.repeat.set(6, 8)
    return texture
  }, [])
  return (
    <group position={[0, 0, 0.12]} scale={[1, 1, ARCH.rise]}>
      {/* A cylinder's axis is y and its arc starts at +z; turned so the axis runs fore and aft. */}
      <mesh position-x={ARCH.middle} rotation-z={-Math.PI / 2} castShadow>
        <cylinderGeometry
          args={[beam - 0.05, beam - 0.05, ARCH.length, 18, 1, true, -Math.PI / 2, Math.PI]}
        />
        <Paint color={B.weaveTint} map={weave} doubleSided />
      </mesh>
      {/* A half torus lies in the xy plane over +y; stood up, then turned to span the beam. */}
      {RIBS.map((x) => (
        <group key={x} position-x={x} rotation-z={Math.PI / 2}>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[beam - 0.03, 0.035, 5, 18, Math.PI]} />
            <Paint color={B.rib} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export function VendorSampan({ center, angle }: { center: [number, number]; angle: number }) {
  const swell = useRef<Group>(null)
  const hull = useMemo(
    () => new ExtrudeGeometry(toShape(PLAN), { depth: DEPTH, bevelEnabled: false }),
    [],
  )
  useFrame(({ clock }) => {
    if (!swell.current) return
    const t = clock.elapsedTime
    // Heave, roll and pitch at unrelated periods, small enough to keep the keel under water.
    swell.current.position.z = 0.035 * Math.sin(t * 0.9)
    swell.current.rotation.set(0.025 * Math.sin(t * 0.7 + 1), 0.01 * Math.sin(t * 0.45), 0)
  })
  return (
    <group position={[center[0], center[1], WATER_LEVEL]} rotation-z={angle}>
      <group ref={swell}>
        <mesh geometry={hull} position-z={keel} castShadow receiveShadow>
          <Paint color={B.hull} />
        </mesh>
        {/* The gunwale: the same outline a little proud of the hull and below the deck, as a dark rubbing strake. */}
        <mesh geometry={hull} position-z={deck - 0.2} scale={[1.015, 1.04, 0.12 / DEPTH]}>
          <Paint color={B.gunwale} />
        </mesh>
        {/* The stem post sweeps up at the bow; the sculling oar trails from the transom. */}
        <mesh position={[half - 0.15, 0, deck + 0.3]} rotation-y={-0.5}>
          <boxGeometry args={[0.12, 0.1, 0.8]} />
          <Paint color={B.gunwale} />
        </mesh>
        <mesh position={[-half - 0.4, 0.3, deck + 0.05]} rotation={[0, 0.25, 0.15]}>
          <boxGeometry args={[1.8, 0.08, 0.05]} />
          <Paint color={B.oar} />
        </mesh>
        <group position-z={deck}>
          <Canopy />
          <Stalls displays={DISPLAYS} />
          <Crew vendors={VENDORS} wares={(ware) => <WareModel ware={ware} />} />
        </group>
      </group>
    </group>
  )
}
