import { Color, DoubleSide } from 'three'
import type { MeshStandardMaterial } from 'three'
import { MeshStandardNodeMaterial } from 'three/webgpu'
import { dot, mix, texture, uv, vec3, vec4 } from 'three/tsl'
import { LeafMaterial } from './translucency.ts'

/**
 * A downloaded plant's own scanned material, kept physically based for the
 * photoreal optics instead of being repainted in toon. Leaf cards (the
 * cut-out parts) also let sunlight through; trunks and branches do not.
 */
export function foliage(
  original: MeshStandardMaterial,
  cutout: boolean,
  /** the palette colour of a bloom that replaces the model's flower colour */
  bloom: string | undefined,
  redLeaves = false,
): MeshStandardNodeMaterial {
  const Material = cutout ? LeafMaterial : MeshStandardNodeMaterial
  const material = new Material({
    color: bloom ? new Color(bloom) : original.color.clone(),
    map: original.map,
    normalMap: original.normalMap,
    roughnessMap: original.roughnessMap,
    roughness: Math.max(original.roughness, 0.6),
    metalness: 0,
    // Cards are cut out rather than blended so they write depth, which sorts
    // them and lets SSGI and the shadow map see every leaf.
    alphaTest: cutout ? 0.5 : 0,
    side: cutout ? DoubleSide : original.side,
  })
  if (redLeaves && original.map) {
    // The source trees are in autumn colour; Shenzhen's are evergreen. A tint
    // can only darken channels, so swap red and green, then mute toward the
    // dusty olive of subtropical street trees.
    const sample = texture(original.map, uv())
    const swapped = sample.rgb.yxz
    const grey = dot(swapped, vec3(0.3, 0.6, 0.1))
    material.colorNode = vec4(mix(swapped, vec3(grey), 0.35).mul(vec3(0.7, 0.78, 0.5)), sample.a)
  }
  return material
}
