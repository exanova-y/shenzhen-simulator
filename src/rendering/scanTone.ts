import { Matrix3, MeshToonMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three'
import type { Texture } from 'three'
import type { Embossed, Frame } from './relief.ts'
import { tones } from './southPark.ts'
import { TUNING } from './tuning.ts'

/**
 * A scanned surface for the ink look. The scan's own colour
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
export function toned<T extends MeshToonMaterial>(material: T, planar?: Matrix3): T {
  material.onBeforeCompile = (shader) => {
    // Project after placing the stone but before bending the street. The three
    // maps must meet at the same joint even on a clipped or staggered stone.
    if (planar) {
      shader.uniforms.pavingUV = { value: planar }
      shader.vertexShader =
        `uniform mat3 pavingUV;\n` +
        shader.vertexShader.replace(
          '#include <uv_vertex>',
          `vec2 pavingPoint = (instanceMatrix * vec4(position, 1.0)).xy;
         vMapUv = (pavingUV * vec3(pavingPoint, 1.0)).xy;
         vNormalMapUv = vMapUv;
         vAoMapUv = vMapUv;`,
        )
    }
    const { steps, toneMin, toneMax } = TUNING.scanTone
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      // The smallest mip is the scan's average: a bias past the last level clamps to it.
      `vec3 scanned = texture2D(map, vMapUv).rgb;
       vec3 average = texture2D(map, vMapUv, 16.0).rgb;
       const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
       float tone = clamp(dot(scanned, LUMA) / max(dot(average, LUMA), 0.01), ${glsl(toneMin)}, ${glsl(toneMax)});
       float band = floor(tone * ${glsl(steps)} + 0.5) / ${glsl(steps)};
       diffuseColor.rgb *= mix(1.0, band, ${glsl(planar ? 0.6 : 1)});`,
    )
  }
  material.customProgramCacheKey = () => (planar ? 'scan-tone-planar' : 'scan-tone')
  return material
}

/** The same mall frame and scan repeat as the WebGPU paving, with ink lighting. */
export function inkPaving(
  kind: Embossed,
  frame: Frame,
  color: string,
  maps: { color: Texture; normal: Texture; orm: Texture },
) {
  const { span } = TUNING.relief[kind]
  const {
    origin: [x, y],
    angle,
  } = frame
  const projection = new Matrix3()
    .setUvTransform(0, 0, 1 / span, 1 / span, angle, 0, 0)
    .multiply(new Matrix3().makeTranslation(-x, -y))
  const { color: map, normal, orm } = maps
  const material = new MeshToonMaterial({
    color,
    gradientMap: tones,
    map,
    normalMap: normal,
    aoMap: orm,
  })
  // Fine grain can otherwise flip adjacent pixels between cel lighting bands.
  material.normalScale.setScalar(0.5)
  material.name = kind
  material.userData.scan = { map, planar: { ...frame, span } }
  return toned(material, projection)
}
