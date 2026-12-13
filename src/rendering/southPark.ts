import {
  DataTexture,
  DoubleSide,
  FrontSide,
  MeshToonMaterial,
  NearestFilter,
  RedFormat,
} from 'three'
import type { Texture } from 'three'
import { TUNING } from './tuning.ts'

// Three flat tones instead of a smooth falloff: shade, mid, lit. The shade is
// kept light because the reference illustration barely darkens its shadows.
export const tones = new DataTexture(
  new Uint8Array(TUNING.southPark.tones),
  TUNING.southPark.tones.length,
  1,
  RedFormat,
)
tones.minFilter = tones.magFilter = NearestFilter
tones.needsUpdate = true

const glsl = (n: number) => (Number.isInteger(n) ? `${n}.0` : `${n}`)

/** The scene's cel-shaded paint as a plain material, for meshes not built in JSX. */
export function toon(
  color: string,
  map: Texture | null,
  cutout: boolean,
  swapRedGreen = false,
): MeshToonMaterial {
  const material = new MeshToonMaterial({
    color,
    map,
    gradientMap: tones,
    // Leaf cards are cut out rather than blended so they write depth, which
    // both sorts them correctly and lets the ink pass see their edges.
    alphaTest: cutout ? TUNING.southPark.alphaTest : 0,
    side: cutout ? DoubleSide : FrontSide,
  })
  if (swapRedGreen) {
    // A tint can only darken channels, so it cannot turn autumn-red leaves
    // green. Exchanging the texture's red and green channels can; the
    // desaturation and factor afterwards dim it to the scene's pigments.
    material.onBeforeCompile = (shader) => {
      const { swapGrey, swapGain } = TUNING.southPark
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>\n vec3 swapped = diffuseColor.grb; float grey = dot(swapped, vec3(0.3, 0.6, 0.1)); diffuseColor.rgb = mix(swapped, vec3(grey), ${glsl(swapGrey)}) * vec3(${swapGain.map(glsl).join(', ')});`,
      )
    }
    material.customProgramCacheKey = () => 'swap-red-green'
  }
  return material
}
