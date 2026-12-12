/**
 * A stilt-rooted mangrove built in code, as the parts of a model (models.ts Part):
 * in the unit frame (on the origin, 1 tall, z up) so GreenerySpecies instances it
 * like any downloaded tree. Built because the free mangrove downloads were textureless
 * crossed billboard cards, which read as paper from a walkway and carry no prop roots,
 * the one thing that makes a mangrove read as one. No React.
 */
import {
  CatmullRomCurve3,
  CylinderGeometry,
  IcosahedronGeometry,
  Matrix4,
  TubeGeometry,
} from 'three'
import { Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PLANTS } from '../chroma/gamut.ts'
import { toon } from '../rendering/southPark.ts'
import { seeded } from '../street/polygon.ts'
import type { Part } from './models.ts'

// Fractions of the tree's height. The origin is the water's surface.
const KNEE = 0.12 // where the roots gather into the trunk's foot
const FORK = 0.52 // where the trunk splits into limbs
const ROOTS = 18
const LIMBS = 6
const LOBES = 14
// Below the surface, so each root's foot is drowned rather than resting on the water.
const SUNK = -0.03

const tube = (points: number[][], radius: number) =>
  new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), 12, radius, 5)

/** Trunk, prop roots arching out and down into the water, and the limbs to the crown. */
function bole(random: () => number): BufferGeometry {
  const trunk = new CylinderGeometry(0.022, 0.034, FORK - KNEE, 8)
    .rotateX(Math.PI / 2)
    .translate(0, 0, (KNEE + FORK) / 2)
  const roots = Array.from({ length: ROOTS }, (_, k) => {
    const around = ((k + random() * 0.6) / ROOTS) * Math.PI * 2
    const [c, s] = [Math.cos(around), Math.sin(around)]
    // Leaves the trunk anywhere up to a third of the height: the higher, the farther out it lands.
    const from = KNEE + random() * 0.2
    const reach = 0.1 + from * 0.6 + random() * 0.06
    // Out and slightly up first, then the long fall to the water: the stilt's arch.
    return tube(
      [
        [0, 0, from],
        [c * reach * 0.35, s * reach * 0.35, from + 0.04],
        [c * reach * 0.75, s * reach * 0.75, from * 0.55],
        [c * reach, s * reach, SUNK],
      ],
      0.008 + random() * 0.005,
    )
  })
  const limbs = Array.from({ length: LIMBS }, (_, k) => {
    const around = ((k + random() * 0.5) / LIMBS) * Math.PI * 2
    const reach = 0.14 + random() * 0.14
    const [c, s] = [Math.cos(around), Math.sin(around)]
    return tube(
      [
        [0, 0, FORK - 0.04],
        [c * reach * 0.5, s * reach * 0.5, FORK + 0.08],
        [c * reach, s * reach, FORK + 0.14 + random() * 0.06],
      ],
      0.011,
    )
  })
  return mergeGeometries([trunk, ...roots, ...limbs])
}

/** A low, wide crown: overlapping squashed lumps, so the ink pass draws a cloud-edged canopy. */
function canopy(random: () => number): BufferGeometry {
  const lobes = Array.from({ length: LOBES }, (_, k) => {
    const around = (k / LOBES) * Math.PI * 2 + random()
    const out = k === 0 ? 0 : 0.08 + random() * 0.24
    const r = 0.12 + random() * 0.09
    return new IcosahedronGeometry(1, 1).applyMatrix4(
      new Matrix4()
        .makeTranslation(out * Math.cos(around), out * Math.sin(around), 0.7 + random() * 0.12)
        .multiply(new Matrix4().makeScale(r, r, r * 0.75)),
    )
  })
  return mergeGeometries(lobes)
}

let built: Part[] | null = null

/** The mangrove's parts: bark and leaves, built once and shared by every tree. */
export function mangroveParts(): Part[] {
  if (built) return built
  // One seed: every mangrove is the same tree, turned and sized differently (lodPlants.footing).
  const random = seeded(17)
  const { bark, crown } = PLANTS.mangrove
  built = [
    { geometry: bole(random), material: toon(bark!, null, false), matrix: new Matrix4() },
    { geometry: canopy(random), material: toon(crown, null, false), matrix: new Matrix4() },
  ]
  return built
}
