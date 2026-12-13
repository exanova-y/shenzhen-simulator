import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Suspense, useEffect, useMemo } from 'react'
import { Box3, Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three'
import type { Object3D } from 'three'
import { rooted, thinned } from '../rendering/thinning.ts'
import type { Fade } from '../rendering/thinning.ts'
import { BED } from '../street/greenery.ts'
import type { Bed } from '../street/greenery.ts'
import { distanceToLine, seeded } from '../street/polygon.ts'
import type { Point } from '../street/types.ts'
import type { Flora } from './flora.ts'
import { Lattice } from './meadowLattice.ts'
import { exposedPlant } from './leafExposure.ts'
import type { Part } from './models.ts'
import { CHROMA } from '../chroma/gamut.ts'
import { V2 } from '../rendering/regime.ts'

// The planter beds' grass and weeds over bare soil, in v2 optics: the "grass field" pack's
// example #1 (cut grass, small plants #1 and #2, wild flowers), built by scripts/meadow.ts.
// Each setting keeps the pack's particle size (size × hair length, in its units) and its
// share of the count. The pack's density, thousands to a plane, is far past a street's
// budget everywhere at once; so every bed has a sparse layer of all four, and near the walker
// an extra dense layer of cut grass that thins out with distance (thinning.ts), in tiles
// built as the walker approaches (meadowLattice.ts).
const SETTINGS = {
  cut: { count: 5000, size: 0.1 * 8.9, random: 0.33 },
  herbs: { count: 20, size: 0.13 * 7.2, random: 0 },
  ferns: { count: 35, size: 0.3 * 4.0, random: 0.47 },
  flowers: { count: 4, size: 0.11 * 6.84, random: 0 },
}
type Setting = keyof typeof SETTINGS
// Clumps of cut grass per square metre. The ink look draws the scene twice (paint, normals) and
// again for every copy of the cell, and cannot thin by distance (thinning.ts is WebGPU), so it
// sows the lawns once, with no dense layer near the walker; but as a deep pile, since in the ink
// look the grass is all there is of the lawn (Greenery.tsx draws it without its inked tile).
const CUT = { everywhere: V2 ? 40 : 140, near: 2000 }
// Metres from the camera: the dense layer is full out to inner and gone by outer.
const FADE: Fade = { inner: 7, outer: 12 }
const METRES = 0.32 // per pack unit: cut grass then stands about 28 cm, a lawn left to grow
const CARPET_CLEARANCE = 0.8 // metres from a flower carpet's centreline
const ALPHA_TEST = 0.3
const URL = `${import.meta.env.BASE_URL}models/meadow.glb`
const PLAIN: Flora = {
  model: 'meadow.glb',
  crown: CHROMA.meadow.crown,
  leaf: CHROMA.meadow.crown,
  trunk: 0,
  spread: 0,
}
const UP = new Vector3(0, 0, 1)

interface Sprout {
  setting: Setting
  at: Point
  /** 0..1, picks the prop and its size and turn */
  draw: [prop: number, size: number, turn: number]
}

/** Where props grow on one bed: `cut` clumps a square metre and the rest in the pack's ratio. */
function sow(bed: Bed, carpets: Point[][], inset: number, cut: number, settings: Setting[]) {
  const random = seeded(Math.round(bed.center[0] * 131 + bed.center[1] * 7 + cut))
  const [length, width] = [bed.length - 2 * inset, bed.width - 2 * inset]
  const [c, s] = [Math.cos(bed.angle), Math.sin(bed.angle)]
  const sprouts: Sprout[] = []
  for (const setting of settings) {
    const mean = (length * width * cut * SETTINGS[setting].count) / SETTINGS.cut.count
    const n = Math.floor(mean) + (random() < mean % 1 ? 1 : 0)
    for (let i = 0; i < n; i++) {
      const [a, b] = [(random() - 0.5) * length, (random() - 0.5) * width]
      const at: Point = [bed.center[0] + a * c - b * s, bed.center[1] + a * s + b * c]
      const draw: Sprout['draw'] = [random(), random(), random()]
      if (bed.kind !== 'hedge' && carpets.some((l) => distanceToLine(l, at) < CARPET_CLEARANCE))
        continue
      sprouts.push({ setting, at, draw })
    }
  }
  return sprouts
}

interface Prop {
  parts: Part[]
  /** pack units tall, as exported */
  height: number
}
type Kit = Record<Setting, Prop[]>

/** The pack's props by setting, each as instanceable parts 1 tall, z up (models.ts). */
function props(scene: Object3D): Kit {
  scene.updateMatrixWorld(true)
  const out: Kit = { cut: [], herbs: [], ferns: [], flowers: [] }
  scene.traverse((node) => {
    const setting = node.name.split('|')[0] as Setting
    if (!(setting in out) || !node.name.includes('|')) return
    const height = new Box3().setFromObject(node).getSize(new Vector3()).y
    const parts = exposedPlant(node, PLAIN)
    // A lower cut-out than leaves' 0.5: thin blades thin further in the distant mip levels.
    for (const part of parts) part.material.alphaTest = ALPHA_TEST
    out[setting].push({ parts, height })
  })
  return out
}

/** One instanced mesh per prop part, holding every sprout that drew that prop. */
function plant(kit: Kit, sprouts: Sprout[], fade?: Fade): InstancedMesh[] {
  const placed = new Map<Prop, Matrix4[]>()
  const [at3, turn, scale] = [new Vector3(), new Quaternion(), new Vector3()]
  for (const { setting, at, draw } of sprouts) {
    const choices = kit[setting]
    if (!choices.length) continue
    const prop = choices[Math.floor(draw[0] * choices.length)]
    const { size, random } = SETTINGS[setting]
    const metres = prop.height * size * METRES * (1 - random * draw[1])
    const matrix = new Matrix4().compose(
      at3.set(at[0], at[1], BED.height),
      turn.setFromAxisAngle(UP, draw[2] * Math.PI * 2),
      scale.setScalar(metres),
    )
    const list = placed.get(prop)
    if (list) list.push(matrix)
    else placed.set(prop, [matrix])
  }
  const m = new Matrix4()
  return [...placed].flatMap(([prop, matrices]) =>
    prop.parts.map((part) => {
      const roots =
        fade && new Float32Array(matrices.flatMap((each) => each.elements.slice(12, 15)))
      const geometry = roots ? rooted(part.geometry, roots) : part.geometry
      const material = fade ? thinned(part.material, fade) : part.material
      const mesh = new InstancedMesh(geometry, material, matrices.length)
      matrices.forEach((each, i) => mesh.setMatrixAt(i, m.multiplyMatrices(each, part.matrix)))
      mesh.receiveShadow = true
      // Leaf cards carry their own cut-out for the ink pass's normals (models.ts).
      if (part.ink) mesh.userData.inkMaterial = part.ink
      mesh.frustumCulled = false // spans a bed or the street; bounds are not kept for it
      return mesh
    }),
  )
}

interface Props {
  beds: Bed[]
  carpets: Point[][]
  inset: number
}

function Field({ beds, carpets, inset }: Props) {
  const { scene } = useGLTF(URL)
  const { everywhere, dense } = useMemo(() => {
    const kit = props(scene)
    const all = Object.keys(SETTINGS) as Setting[]
    const everywhere = new Group()
    for (const bed of beds)
      everywhere.add(...plant(kit, sow(bed, carpets, inset, CUT.everywhere, all)))
    const dense = new Lattice(V2 ? beds : [], inset, BED.height, FADE.outer, (tile) =>
      new Group().add(...plant(kit, sow(tile, carpets, inset, CUT.near, ['cut']), FADE)),
    )
    return { everywhere, dense }
  }, [scene, beds, carpets, inset])
  useEffect(() => () => dense.dispose(), [dense])
  useFrame(({ camera }) => dense.update(camera.position))
  return (
    <>
      <primitive object={everywhere} dispose={null} />
      <primitive object={dense.group} dispose={null} />
    </>
  )
}

/** Grass, small plants and dandelions over every planter bed: sparse far off, dense near. */
export function Meadow(props: Props) {
  return (
    <Suspense fallback={null}>
      <Field {...props} />
    </Suspense>
  )
}
