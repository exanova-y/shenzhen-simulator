import { TextureLoader, RepeatWrapping } from 'three'
import type { Texture } from 'three'
import type { MeshStandardNodeMaterial } from 'three/webgpu'
import {
  Fn,
  faceDirection,
  float,
  materialColor,
  mix,
  normalView,
  normalWorld,
  positionView,
  positionWorld,
  texture,
  triplanarTexture,
  vec3,
} from 'three/tsl'
import type { Node } from 'three/webgpu'
import { load } from '../surfaces.ts'
import { TUNING } from '../tuning.ts'

/** The scanned barks in public/textures/pbr (scripts/pbr.ts): pale furrowed Bark001, smooth Bark015, scaly Bark014 for the palm. */
export type Bark = 'barkPale' | 'barkSmooth' | 'barkPalm'

/** Metres one tile covers: estimated from the furrow size, except Bark014's 1.2 m from its metadata. */
// (rendering.json bark.span; bark.depth and bark.own below likewise.)
const SPAN: Record<Bark, number> = TUNING.bark.span
// Relief depth of the bump, in the height map's units per screen step. The pale bark is furrowed deep.
const DEPTH: Record<Bark, number> = TUNING.bark.depth
// How much of the model's own painted bark survives under the scan: enough to keep each
// species' hue where its texture has one, little enough that the scan's grain reads.
const OWN = TUNING.bark.own

const heights = new Map<Bark, Texture>()
const height = (kind: Bark) => {
  let map = heights.get(kind)
  if (!map) {
    map = new TextureLoader().load(`${import.meta.env.BASE_URL}textures/pbr/${kind}/height.jpg`)
    map.wrapS = map.wrapT = RepeatWrapping
    heights.set(kind, map)
  }
  return map
}

/**
 * Bump from any height, by screen-space derivatives (Mikkelsen 2010, as three's
 * BumpMapNode). BumpMapNode itself needs a single texture with UVs to offset; a
 * triplanar height is three, so its derivatives are taken directly.
 */
const bump = Fn(([h, depth]: [Node<'float'>, Node<'float'>]) => {
  const dx = positionView.dFdx().normalize()
  const dy = positionView.dFdy().normalize()
  const r1 = dy.cross(normalView)
  const r2 = normalView.cross(dx)
  const det = dx.dot(r1).mul(faceDirection)
  const grad = det
    .sign()
    .mul(h.dFdx().mul(r1).add(h.dFdy().mul(r2)))
    .mul(depth)
  return det.abs().mul(normalView).sub(grad).normalize()
})

/**
 * Lays a scanned bark over a tree model's trunk and boughs. The scan is mapped by world
 * position from three sides: the models' UVs are laid out for their own small painted
 * bark and would stretch a metre-scale scan; trees never move, so world space is stable.
 */
export function bark(material: MeshStandardNodeMaterial, kind: Bark, own?: Texture | null) {
  const set = load(kind)
  const scale = float(1 / SPAN[kind])
  const sample = (map: Texture) =>
    triplanarTexture(texture(map), null, null, scale, positionWorld, normalWorld)
  const scan = sample(set.color).rgb
  const painted = own ? texture(own).rgb.mul(materialColor) : vec3(materialColor)
  // Luminance of the scan carries its grain; the model's colour, a little of the hue.
  material.colorNode = mix(scan, scan.mul(painted).mul(2), OWN)
  const orm = sample(set.orm)
  material.aoNode = orm.r
  material.roughnessNode = orm.g
  material.metalnessNode = float(0)
  material.normalNode = bump(sample(height(kind)).r, float(DEPTH[kind]))
  material.userData.scan = { map: set.color, triplanar: SPAN[kind] }
  material.name = kind
  return material
}
