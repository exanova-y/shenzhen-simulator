import { RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three'
import type { MeshToonMaterial, Texture } from 'three'
import { TUNING } from './tuning.ts'

/**
 * A scanned surface for the ink look, which cannot use it as scanned: toon
 * shading has no use for normal or roughness maps, and the scan's own colour
 * would fight the palette. Only its tone is kept: how much lighter or darker
 * each point is than the scan's average, in a few flat steps like the cel
 * bands, multiplied into the palette colour. Stones gain their mottling and
 * stay the colour they were painted.
 */
const glsl = (n: number) => (Number.isInteger(n) ? `${n}.0` : `${n}`)
const loader = new TextureLoader()
const scans = new Map<string, Texture>()

/** The colour map of a set in public/textures/pbr, tiled once per `tile` UV units. */
export function scan(name: string, tile: number): Texture {
  const key = `${name}|${tile}`
  let texture = scans.get(key)
  if (!texture) {
    texture = loader.load(`${import.meta.env.BASE_URL}textures/pbr/${name}/color.jpg`)
    texture.wrapS = texture.wrapT = RepeatWrapping
    texture.repeat.setScalar(1 / tile)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = TUNING.scanTone.anisotropy
    scans.set(key, texture)
  }
  return texture
}

/** Makes a toon material read its map as tone about the map's mean, not as colour. */
export function toned<T extends MeshToonMaterial>(material: T): T {
  material.onBeforeCompile = (shader) => {
    const { steps, toneMin, toneMax } = TUNING.scanTone
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      // The smallest mip is the scan's average: a bias past the last level clamps to it.
      `vec3 scanned = texture2D(map, vMapUv).rgb;
       vec3 average = texture2D(map, vMapUv, 16.0).rgb;
       const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
       float tone = clamp(dot(scanned, LUMA) / max(dot(average, LUMA), 0.01), ${glsl(toneMin)}, ${glsl(toneMax)});
       diffuseColor.rgb *= floor(tone * ${glsl(steps)} + 0.5) / ${glsl(steps)};`,
    )
  }
  material.customProgramCacheKey = () => 'scan-tone'
  return material
}
