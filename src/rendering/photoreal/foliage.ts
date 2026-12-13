import { Color, DoubleSide } from 'three'
import type { MeshStandardMaterial } from 'three'
import { MeshStandardNodeMaterial } from 'three/webgpu'
import type { Node } from 'three/webgpu'
import { dot, materialColor, max, mix, smoothstep, texture, uv, vec3, vec4 } from 'three/tsl'
import { bark, type Bark } from './bark.ts'
import { grassy } from './sward.ts'
import { LeafMaterial } from './translucency.ts'
import { TUNING } from '../tuning.ts'

/**
 * A downloaded plant's own scanned material, kept physically based for the
 * v2 optics instead of being repainted in toon. Leaf cards (the
 * cut-out parts) also let sunlight through and take grass's surface (sward.ts);
 * trunks, branches and blooms do not.
 */
export function foliage(
  original: MeshStandardMaterial,
  cutout: boolean,
  /** the palette colour of a bloom that replaces the model's flower colour */
  bloom: string | undefined,
  redLeaves = false,
  /** the hue the leaves' green takes (FLORA's leaf), at the texture's own lightness */
  leaf?: string,
  /** the scanned bark for the model's trunk material (one named Bark… or …trunk, as the palm's) */
  scannedBark?: Bark,
): MeshStandardNodeMaterial {
  const tune = TUNING.foliage
  const Material = cutout ? LeafMaterial : MeshStandardNodeMaterial
  const material = new Material({
    color: bloom ? new Color(bloom) : original.color.clone(),
    map: original.map,
    normalMap: original.normalMap,
    roughnessMap: original.roughnessMap,
    roughness: Math.max(original.roughness, tune.roughnessFloor),
    metalness: 0,
    // Cards are cut out rather than blended so they write depth, which sorts
    // them and lets SSGI and the shadow map see every leaf.
    alphaTest: cutout ? tune.alphaTest : 0,
    side: cutout ? DoubleSide : original.side,
  })
  if (redLeaves && original.map) {
    // The source trees are in autumn colour; Shenzhen's are evergreen. A tint
    // can only darken channels, so swap red and green and grey them a little;
    // the species' leaf colour (chroma/palette.ts) then sets the green.
    const sample = texture(original.map, uv())
    const swapped = sample.rgb.yxz
    const grey = dot(swapped, vec3(0.3, 0.6, 0.1))
    material.colorNode = vec4(mix(swapped, vec3(grey), tune.autumnGrey), sample.a)
  }
  // The palm's fronds are solid, not cut out, so leaves are also known by name.
  if (leaf && !bloom && (cutout || /lea(f|ves)|branche/i.test(original.name))) {
    const hue = new Color(leaf)
    const target = vec3(hue.r, hue.g, hue.b)
    const own =
      (material.colorNode as Node<'vec4'> | null) ??
      (original.map ? texture(original.map, uv()).mul(materialColor) : vec4(materialColor, 1))
    // The target's hue and chroma at the texel's own luminance, so the scan's light and
    // dark survive. Only green texels move: flowers in the atlas (ixora, rhaphiolepis)
    // and the palm's red stalks keep their colour.
    const lum = (c: Node<'vec3'>) => dot(c, vec3(0.2126, 0.7152, 0.0722))
    // An untextured part (the palm's fronds) has no grain to keep, so it takes the colour
    // outright; at its own lightness a dark paint came out near white in the sun.
    const painted = original.map
      ? target.mul(
          lum(own.rgb).div(Math.max(0.2126 * hue.r + 0.7152 * hue.g + 0.0722 * hue.b, 1e-3)),
        )
      : target
    const green = smoothstep(0, tune.greenThreshold, own.g.sub(max(own.r, own.b)))
    material.colorNode = vec4(mix(own.rgb, painted, green), own.a)
  }
  // Leaves scanned with their own relief (a normal map, as the Pyrrosia hedge) keep it.
  if (cutout && !bloom && !original.normalMap) {
    const base =
      (material.colorNode as Node<'vec4'> | null) ??
      (original.map ? texture(original.map, uv()).mul(materialColor) : vec4(materialColor, 1))
    grassy(material, base)
  }
  if (scannedBark && !cutout && !bloom && /bark|trunk/i.test(original.name))
    bark(material, scannedBark, original.map)
  return material
}
