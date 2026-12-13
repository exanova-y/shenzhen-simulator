import type { MeshStandardNodeMaterial, Node } from 'three/webgpu'
import {
  bumpMap,
  clamp,
  dot,
  float,
  mix,
  normalWorld,
  positionWorld,
  texture,
  triplanarTexture,
  vec3,
  vec4,
} from 'three/tsl'
import { load, SPAN } from '../surfaces.ts'
import { TUNING } from '../tuning.ts'

// Measured over the foliage scan (Grass004): mean linear luminance and roughness. Dividing
// by them keeps a plant's average colour and sets its average gloss to a waxy leaf's
// (LEAF.roughness), not the wet sheen the grass scan carries.
const MEAN = { luminance: 0.144, roughness: 0.263 }
// LEAF is rendering.json sward (roughness, detail, bump), read when a material is built.

/**
 * Grass's surface over a plant, in place: blade-scale relief, roughness, crevice
 * shade and a little light-and-dark variation in the plant's own `colour`. Mapped
 * by world position from three sides (triplanar): plant UVs are not in metres,
 * leaf cards face every way, and each instance then sits on its own patch.
 */
export function grassy(material: MeshStandardNodeMaterial, colour: Node<'vec4'>): void {
  const LEAF = TUNING.sward
  const base = vec4(colour)
  const set = load('foliage')
  const scale = float(1 / SPAN.foliage)
  const sample = (map: typeof set.color) =>
    triplanarTexture(texture(map), null, null, scale, positionWorld, normalWorld)
  const albedo = sample(set.color)
  const orm = sample(set.orm)
  const lum = dot(albedo.rgb, vec3(0.2126, 0.7152, 0.0722))
  const detail = mix(float(1), lum.div(MEAN.luminance), LEAF.detail)
  material.colorNode = vec4(base.rgb.mul(detail), base.a)
  const [least, most] = LEAF.roughnessRange
  material.roughnessNode = clamp(orm.g.mul(LEAF.roughness / MEAN.roughness), least, most)
  material.aoNode = orm.r
  material.normalNode = bumpMap(lum, float(LEAF.bump))
}

// The bed's relief: clods and straw, read from the scan's luminance (rendering.json sward.soilBump).

/**
 * A planter's ground: the soil scan (Ground072) under the meadow's grass (scene/Meadow.tsx),
 * with its crevice shade, gloss and relief. Mapped by world position, so a 20 m planter
 * shows 1.75 m tiles, not one stretched one.
 */
export function lawn(material: MeshStandardNodeMaterial): void {
  const set = load('soil')
  const scale = float(1 / SPAN.lawn)
  const sample = (map: typeof set.color) =>
    triplanarTexture(texture(map), null, null, scale, positionWorld, normalWorld)
  const albedo = sample(set.color)
  const lum = dot(albedo.rgb, vec3(0.2126, 0.7152, 0.0722))
  material.colorNode = vec4(albedo.rgb, 1)
  // Node graphs do not export: the scene's glTF (scene/sceneGltf.ts) reads the lay here.
  material.userData.scan = { map: set.color, triplanar: SPAN.lawn }
  const orm = sample(set.orm)
  material.roughnessNode = orm.g
  material.aoNode = orm.r
  material.normalNode = bumpMap(lum, float(TUNING.sward.soilBump))
}
