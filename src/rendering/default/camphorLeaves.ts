import { Color, DoubleSide, MeshDepthMaterial, MeshPhongMaterial, RGBADepthPacking } from 'three'
import type { Material, MeshToonMaterial } from 'three'
import { SPRING } from '../../chroma/palette.ts'
import { unlinedMaterial, leafNormals, type Part } from '../../scene/models.ts'

// Three supplies each light *after* shadow attenuation. Keep its reflected
// diffuse and specular lobe, adding warm transmitted light only from behind.
// DoubleSide has already turned N toward the viewer on back-facing cards.
const lighting = /* glsl */ `
  #include <lights_phong_pars_fragment>
  uniform vec3 camphorTransmission;
  void camphorDirect(IncidentLight light, vec3 p, vec3 n, vec3 eye, vec3 coat,
                     BlinnPhongMaterial leaf, inout ReflectedLight result) {
    RE_Direct_BlinnPhong(light, p, n, eye, coat, leaf, result);
    float back = max(0.0, -dot(n, light.direction));
    float through = 0.52 + 0.38 * max(0.0, -dot(eye, light.direction));
    vec3 tint = mix(leaf.diffuseColor, leaf.diffuseColor.g * camphorTransmission, 0.48);
    result.directDiffuse += light.color * back * through * BRDF_Lambert(tint);
  }
  #undef RE_Direct
  #define RE_Direct camphorDirect
`

// The ink buffers are single-sample, so hardware alpha-to-coverage can't smooth
// their edges. Spread fractional coverage across a 4×4 pixel block instead.
// Paint and ink must keep identical samples or the foliage flag will leak.
const coverage = /* glsl */ `
  #ifdef USE_ALPHATEST
    const mat4 thresholds = mat4(0.,8.,2.,10., 12.,4.,14.,6., 3.,11.,1.,9., 15.,7.,13.,5.);
    ivec2 pixel = ivec2(gl_FragCoord.xy) & 3;
    float radius = clamp(0.5 * fwidth(diffuseColor.a), 0.001, min(alphaTest, 1.0 - alphaTest));
    float covered = smoothstep(alphaTest - radius, alphaTest + radius, diffuseColor.a);
    if (covered < (thresholds[pixel.x][pixel.y] + 0.5) / 16.0) discard;
    diffuseColor.a = 1.0;
  #endif
  #include <alphatest_fragment>
`

function cutout(material: Material) {
  const before = material.onBeforeCompile.bind(material)
  const key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace('#include <alphatest_fragment>', coverage)
  }
  material.customProgramCacheKey = () => key + '|camphor-coverage'
  return material
}

/** For the mapped leaf parts of exposedPlant(). Keep the stock projection and
 * output chunks available for curvature, the local shadow pass and LOD fades. */
export function camphorLeaves(part: Part): Part & { depth: Material } {
  const source = part.material as MeshToonMaterial
  const { map, alphaTest, color, vertexColors } = source
  // Palm fronds are solid geometry. They need the same transmission, with no cutouts.
  const shared = { map, alphaTest, side: DoubleSide }
  const material = new MeshPhongMaterial({
    ...shared,
    color,
    vertexColors,
    shininess: 22,
    specular: new Color(SPRING.coconut).multiplyScalar(0.13),
  })
  const warm = new Color(SPRING.willowGreen)
  warm.multiplyScalar(1 / warm.g)
  material.onBeforeCompile = (shader, renderer) => {
    // exposedPlant owns the palette tint. Reuse it without mutating shared materials.
    source.onBeforeCompile(shader, renderer)
    shader.uniforms.camphorTransmission = { value: warm }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_phong_pars_fragment>', lighting)
      .replace(
        '#include <lights_phong_fragment>',
        `#include <lights_phong_fragment>
          // Keep the entire crown glossy from the side-by-side camera.
          material.specularStrength *= 1.0 - smoothstep(14.0, 36.0, length(vViewPosition));`,
      )
  }
  material.customProgramCacheKey = () => source.customProgramCacheKey() + '|camphor-phong'
  const ink = map ? leafNormals(map) : unlinedMaterial()
  ink.alphaTest = alphaTest
  const depth = new MeshDepthMaterial({ ...shared, depthPacking: RGBADepthPacking })
  return { ...part, material: cutout(material), ink: cutout(ink), depth: cutout(depth) }
}
