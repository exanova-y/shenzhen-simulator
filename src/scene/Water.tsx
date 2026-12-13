import { useFrame } from '@react-three/fiber'
import { canalNormals, canalPaint, waveClock } from '../rendering/ink/canal.ts'
import { V2 } from '../rendering/regime.ts'
import { useEffect, useMemo } from 'react'
import { BufferAttribute, BufferGeometry, ExtrudeGeometry } from 'three'
import type { Bridge } from '../street/water.ts'
import { WATER_DEPTH, WATER_LEVEL } from '../street/water.ts'
import type { Water as WaterBodies } from '../street/water.ts'
import type { Point } from '../street/types.ts'
import { metredBox, toRibbon, toShape } from './geometry.ts'
import { Paint } from '../rendering/Paint.tsx'
import { Guzey } from './Guzey.tsx'
import { PIGMENT, SPRING } from '../chroma/palette.ts'
import { CHROMA } from '../chroma/gamut.ts'
import { Sampan } from './Sampan.tsx'
import { harbour } from './ferry.ts'
import { TEXTURE } from './textures.ts'
import { Yudhister } from './Yudhister.tsx'
import { Yudkowsky } from './Yudkowsky.tsx'
import { waterGrid } from './waterGrid.ts'

const NO_HOLES: Point[][] = []
const COPING_TOP = 0.1 // metres above the paving
// Who takes the seats on the lake's edge, in order.
const SITTERS = [
  <Guzey key="guzey" />,
  <Yudhister key="yudhister" />,
  <Yudkowsky key="yudkowsky" />,
]

/**
 * The basin without its lid, the cap at paving level. The lid faces down, so
 * from above it was never drawn, but it is cut into long slivers whose corners
 * are all but in line. On the torus each corner is bent on its own, which turns
 * some slivers over to face up; they then showed through the water as streaks
 * of downward normals, which the ink pass traced as black trails.
 */
function uncapped(geometry: BufferGeometry): BufferGeometry {
  const position = geometry.attributes.position
  const kept: number[] = []
  for (let i = 0; i < position.count; i += 3) {
    const lid = [i, i + 1, i + 2].every((v) => Math.abs(position.getZ(v)) < 1e-6)
    const floor = [i, i + 1, i + 2].every((v) => Math.abs(position.getZ(v) + WATER_DEPTH) < 1e-6)
    if (!lid && !floor) kept.push(i, i + 1, i + 2)
  }
  const result = new BufferGeometry()
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    const { itemSize } = attribute
    const array = new Float32Array(kept.length * itemSize)
    kept.forEach((v, j) => {
      for (let k = 0; k < itemSize; k++) array[j * itemSize + k] = attribute.getComponent(v, k)
    })
    result.setAttribute(name, new BufferAttribute(array, itemSize))
  }
  geometry.dispose()
  return result
}

/** A basin of water; `holes` are left dry of it (the flood leaves the canal its own basin). */
export function Basin({ outline, holes = NO_HOLES }: { outline: Point[]; holes?: Point[][] }) {
  const shape = useMemo(() => toShape(outline, holes), [outline, holes])
  const surface = useMemo(() => waterGrid(shape), [shape])
  const walls = useMemo(() => {
    // Mirroring an extrusion in z turns it inside out, which is what a basin
    // is: the faces that show are the ones you see from within.
    const geometry = new ExtrudeGeometry(shape, { depth: WATER_DEPTH, bevelEnabled: false })
    geometry.scale(1, 1, -1)
    geometry.computeVertexNormals()
    return uncapped(geometry)
  }, [shape])
  return (
    <>
      <mesh geometry={walls} receiveShadow>
        <Paint color={PIGMENT.granite} surface="concrete" />
      </mesh>
      {/* Reuse the gridded footprint so the bed follows the torus without long cap triangles. */}
      <mesh
        geometry={surface}
        position-z={-WATER_DEPTH}
        receiveShadow
        userData={{ waterGrid: true }}
      >
        {/* No paving down here: plain sandstone under the water's own colour. */}
        <Paint color={SPRING.barkBrown} />
      </mesh>
      <mesh
        position-z={WATER_LEVEL}
        receiveShadow
        geometry={surface}
        userData={{ waterGrid: true, inkMaterial: V2 ? undefined : canalNormals }}
      >
        {V2 ? (
          <Paint color={CHROMA.waterScene.surface} surface="water" />
        ) : (
          <primitive object={canalPaint} attach="material" />
        )}
      </mesh>
    </>
  )
}

function Coping({ line }: { line: Point[] }) {
  const geometry = useMemo(() => toRibbon(line, 0.6), [line])
  return (
    <mesh geometry={geometry} position-z={0.07} receiveShadow>
      <Paint color={CHROMA.waterScene.coping} />
    </mesh>
  )
}

const { footbridge, footbridgeGlass, parapetGlass } = CHROMA.waterScene

function Footbridge({ bridge }: { bridge: Bridge }) {
  // Glass throughout in the ink look, carrying the inked glass tile so the panes and their frames
  // read; v2 keeps a stone deck. UVs in metres, as the tile expects.
  const deck = useMemo(() => metredBox(3, bridge.span, 0.24), [bridge.span])
  const side = useMemo(() => metredBox(0.12, bridge.span, 0.55), [bridge.span])
  return (
    // Local x runs along the canal, so the deck's long side is local y.
    <group position={[bridge.center[0], bridge.center[1], 0]} rotation-z={bridge.angle}>
      <mesh geometry={deck} position-z={0.12} castShadow={V2} receiveShadow>
        <Paint
          color={V2 ? footbridge : footbridgeGlass}
          map={V2 ? undefined : TEXTURE.glass}
          glazed
        />
      </mesh>
      {[-1.4, 1.4].map((x) => (
        <mesh key={x} geometry={side} position={[x, 0, 0.52]} castShadow={V2}>
          <Paint color={parapetGlass} map={V2 ? undefined : TEXTURE.glass} glazed />
        </mesh>
      ))}
    </group>
  )
}

/**
 * The canal's stone edges and the people sitting on them: the paved street's alone. Flooded,
 * the water stands over the edges, and the copings would lie on it as two stone stripes.
 */
export function Banks({ water }: { water: WaterBodies }) {
  return (
    <>
      {water.banks.map((line, i) => (
        <Coping key={i} line={line} />
      ))}
      {water.seats.map((seat, i) => (
        <group key={i} position={[...seat.position, COPING_TOP]} rotation-z={seat.angle}>
          {SITTERS[i]}
        </group>
      ))}
    </>
  )
}

/** The canal, its lake, footbridges and boats; its stone edges are Banks. */
export function Water({ water }: { water: WaterBodies }) {
  // The walker rides these; cleared when the water goes, so no ghost boat stays underfoot.
  useEffect(() => {
    harbour.boats = water.boats
    return () => void (harbour.boats = [])
  }, [water])
  useFrame(({ clock }) => {
    waveClock.value = clock.elapsedTime
  })
  return (
    <>
      {water.basins.map((outline, i) => (
        <Basin key={i} outline={outline} />
      ))}
      {water.bridges.map((bridge, i) => (
        <Footbridge key={i} bridge={bridge} />
      ))}
      {water.boats.map((boat, i) => (
        <Sampan key={i} boat={boat} index={i} />
      ))}
    </>
  )
}
