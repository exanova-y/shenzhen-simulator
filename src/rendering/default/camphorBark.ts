import {
  Matrix4,
  MeshDepthMaterial,
  MeshNormalMaterial,
  MeshStandardMaterial,
  RGBADepthPacking,
} from 'three'
import type { Material, Texture } from 'three'
import type { Part } from '../../scene/models.ts'
import { TUNING } from '../tuning.ts'
import { barkMesh, TRUNK } from './barkMesh.ts'

type Maps = { color: Texture; normal: Texture; height: Texture }
type Bark = keyof typeof TUNING.bark.span

const surface = /* glsl */ `
  varying vec3 barkPoint;
  varying vec3 barkBlend;
  flat varying float barkDetail;
`
const relief = /* glsl */ `
  #include <begin_vertex>
  // tile() moves the camera to each copy. Measure from the same root as the
  // instance batches so relief is zero when the coarse mesh replaces it.
  // The cached local shadow is rendered without instances at species scale.
  float scaleMetres = treeHeight;
  float reach = 0.0;
  #ifdef USE_INSTANCING
    scaleMetres = length(instanceMatrix[2].xyz);
    reach = distance((modelMatrix * instanceMatrix[3]).xyz, cameraPosition);
  #endif
  barkDetail = 1.0 - smoothstep(12.0, 24.0, reach);
  // Centre the scan on the trunk so mirror axes fall outside the main stem.
  barkPoint = position * scaleMetres / barkSpan + vec3(0.5, 0.5, 0.0);
  vec3 axes = normal * normal;
  axes *= axes;
  barkBlend = axes / max(dot(axes, vec3(1.0)), 1e-6);
  float trunk = 1.0 - smoothstep(0.29, ${TRUNK}, position.z);
  float fade = trunk * (1.0 - smoothstep(3.0, 12.0, reach));
  if (fade > 0.0) {
    // The 45 mm lattice needs a filtered height. Smaller furrows are carried
    // by the fragment normal map, leaving the silhouette stable in motion.
    float lod = max(0.0, log2(float(textureSize(barkHeight, 0).x) * 0.022 / barkSpan));
    vec3 h = vec3(textureLod(barkHeight, barkPoint.yz, lod).r,
                  textureLod(barkHeight, barkPoint.xz, lod).r,
                  textureLod(barkHeight, barkPoint.xy, lod).r);
    transformed += normal * ((dot(h, barkBlend) - 0.5) * barkRelief * fade / scaleMetres);
  }
`
const grain = /* glsl */ `
  diffuseColor.rgb *= texture2D(map, barkPoint.yz).rgb * barkBlend.x
                    + texture2D(map, barkPoint.xz).rgb * barkBlend.y
                    + texture2D(map, barkPoint.xy).rgb * barkBlend.z;
`

// Each projection has its own tangent frame. Combining normal-map RGB values
// directly would rotate the grain as the tree turns away from the camera.
const detail = ['yz', 'xz', 'xy']
  .map(
    (plane, i) => `
  getTangentFrame(-vViewPosition, normal, barkPoint.${plane}) *
  (texture2D(normalMap, barkPoint.${plane}).xyz * 2.0 - 1.0) *
  vec3(1.0 - 2.0 * mod(floor(barkPoint.${plane}), 2.0), 1.0) * barkBlend[${i}]
`,
  )
  .join(' + ')

export function camphorBark(
  part: Part,
  height: number,
  maps: Maps,
  bark: Bark = 'barkPale',
): Part & { depth: Material } {
  function displace(material: Material) {
    const before = material.onBeforeCompile.bind(material)
    const key = material.customProgramCacheKey()
    material.onBeforeCompile = (shader, renderer) => {
      before(shader, renderer)
      Object.assign(shader.uniforms, {
        treeHeight: { value: height },
        barkSpan: { value: TUNING.bark.span[bark] },
        // Preserve the camphor's 30 mm peak-to-valley span at depth 2.5.
        barkRelief: { value: 0.012 * TUNING.bark.depth[bark] },
        barkHeight: { value: maps.height },
      })
      shader.vertexShader =
        surface +
        `
        uniform float treeHeight, barkSpan, barkRelief;
        uniform sampler2D barkHeight;
      ` +
        shader.vertexShader.replace('#include <begin_vertex>', relief)
      if (material instanceof MeshDepthMaterial) return
      shader.fragmentShader =
        surface +
        shader.fragmentShader
          .replace('#include <map_fragment>', grain)
          .replace(
            '#include <normal_fragment_maps>',
            `if (barkDetail > 0.0) normal = normalize(mix(normal, (${detail}), barkDetail));`,
          )
      if (material instanceof MeshNormalMaterial) {
        // Preserve the plant flag that keeps the ink pass from outlining every furrow.
        shader.fragmentShader = shader.fragmentShader.replace(
          'gl_FragColor.a = 1.0;',
          'gl_FragColor.a = 0.0;',
        )
      }
    }
    material.customProgramCacheKey = () => key + '|camphor-bark'
    return material
  }

  return {
    matrix: new Matrix4(),
    geometry: barkMesh(part, height),
    material: displace(
      new MeshStandardMaterial({ map: maps.color, normalMap: maps.normal, roughness: 0.9 }),
    ),
    ink: displace(new MeshNormalMaterial({ normalMap: maps.normal })),
    depth: displace(new MeshDepthMaterial({ depthPacking: RGBADepthPacking })),
  }
}
