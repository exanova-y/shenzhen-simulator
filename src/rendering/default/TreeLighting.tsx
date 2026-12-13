import { Color, type WebGLProgramParametersWithUniforms } from 'three'
import { ENVIRONS } from '../../chroma/environs.ts'
import { SPRING } from '../../chroma/palette.ts'
import { DETAIL_RANGE, DETAIL_RANGE_TORUS } from '../../scene/lodPlants.ts'

// One habitat instance contains both wood and leaves. The trunk rings in
// habitatTree stay inside 0.04 radii and the innermost leaf ring starts at 0.089.
// Measure at the vertices, before interpolation across the closed crown caps.
const habitat = /* glsl */ `
  float rangeEnd = ${DETAIL_RANGE[1]}.0;
  #ifdef STREET_CELL
    if (bendOn > 0.5) rangeEnd = ${DETAIL_RANGE_TORUS[1]}.0;
  #endif
  vec4 root = modelMatrix * instanceMatrix[3];
  float reach = distance(root.xyz, cameraPosition);
  float lit = 1.0 - smoothstep(0.8 * rangeEnd, rangeEnd, reach);
  float leaf = step(0.06, length(position.xy));
  vTreeLight = vec2(leaf, 1.0 - position.z) * lit;
`

// Closed crowns have no cutout atlas. Add broad highlights and transmitted
// sunlight to the existing material, reusing the street's filtered sun shadows.
const sunlight = /* glsl */ `
  #include <lights_physical_pars_fragment>
  uniform vec3 treeTint;
  void treeDirect(IncidentLight light, vec3 p, vec3 n, vec3 eye, vec3 coat,
                  PhysicalMaterial tree, inout ReflectedLight result) {
    RE_Direct_Physical(light, p, n, eye, coat, tree, result);
    float back = max(0.0, -dot(n, light.direction));
    float through = 0.14 + 0.22 * max(0.0, -dot(eye, light.direction));
    vec3 tint = mix(tree.diffuseColor, tree.diffuseColor.g * treeTint, 0.48);
    result.directDiffuse += light.color * back * through * vTreeLight.x * BRDF_Lambert(tint);
  }
  #undef RE_Direct
  #define RE_Direct treeDirect
`

const transmission = new Color(SPRING.willowGreen)
transmission.multiplyScalar(1 / transmission.g)
const paving = new Color(ENVIRONS.pavement.pale)

// Keep callbacks stable. The curvature pass wraps each one only once.
function lighting(weights: string) {
  const varying = 'varying vec2 vTreeLight;\n'
  return {
    customProgramCacheKey: () => 'tree-light|' + weights,
    onBeforeCompile(shader: WebGLProgramParametersWithUniforms) {
      shader.uniforms.treeTint = { value: transmission }
      shader.uniforms.treePaving = { value: paving }
      shader.vertexShader =
        varying +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n' + weights,
        )
      shader.fragmentShader =
        varying +
        'uniform vec3 treePaving;\n' +
        shader.fragmentShader
          .replace('#include <lights_physical_pars_fragment>', sunlight)
          .replace(
            '#include <roughnessmap_fragment>',
            `
          #include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, 0.61, vTreeLight.x);
        `,
          )
          .replace(
            '#include <lights_fragment_end>',
            `
          #include <lights_fragment_end>
          float groundFacing = clamp(0.5 - 0.5 * dot(normal, viewMatrix[1].xyz), 0.0, 1.0);
          reflectedLight.indirectDiffuse += BRDF_Lambert(diffuseColor.rgb) *
            ambientLightColor * treePaving * groundFacing * vTreeLight.y;
        `,
          )
    },
  }
}

const automatic = lighting(habitat)
const crown = lighting('vTreeLight = vec2(1.0, 0.3 * (1.0 - position.z));')
const wood = lighting('vTreeLight = vec2(0.0, 0.75 - 0.5 * position.y);')

/** Auto habitat batches share one material down to LOD 0. Forced LOD 1
 * uses separate unit cylinders and clumped crowns at any distance. */
export function TreeLighting({ color, trunk }: { color?: string; trunk?: boolean }) {
  if (!color)
    return <meshStandardMaterial vertexColors flatShading roughness={0.85} {...automatic} />
  return <meshStandardMaterial color={color} roughness={0.85} {...(trunk ? wood : crown)} />
}
