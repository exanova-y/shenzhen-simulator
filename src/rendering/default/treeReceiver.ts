import { Color, Vector4, type Material, type Matrix4, type DepthTexture } from 'three'
import { ENVIRONS } from '../../chroma/environs.ts'
import { leafReceiver, type leafOffset } from './leafOffset.ts'

// Four hardware-filtered depth comparisons. Keep sky and end-window fill in
// shade. A small bias measured in shadow texels keeps leaf cards off themselves.
const shade = /* glsl */ `
  #include <lights_fragment_end>
  vec3 receiver = vTreeShadow;
  ${leafReceiver}
  receiver.z -= 1.35 / treeTile;
  receiver.xy = (clamp(receiver.xy, vec2(1.0 / treeTile), vec2(1.0 - 1.0 / treeTile)) + vTile) / treeGrid;
  vec2 halfTexel = vec2(0.5, -0.5) / (treeGrid * treeTile);
  float sunVisible = 0.25 * (
    texture(treeDepth, receiver + vec3(halfTexel.xx, 0.0)) +
    texture(treeDepth, receiver + vec3(halfTexel.xy, 0.0)) +
    texture(treeDepth, receiver + vec3(halfTexel.yx, 0.0)) +
    texture(treeDepth, receiver + vec3(halfTexel.yy, 0.0))
  );
  // Overlapping leaves should lose the sun glint completely. Leave the sky
  // and paving bounce intact so shaded leaves still carry their green tint.
  #ifdef PHONG
    float directVisibility = mix(0.12, 1.0, sunVisible);
    float glossVisibility = sunVisible;
  #else
    float directVisibility = mix(0.63, 1.0, sunVisible);
    float glossVisibility = directVisibility;
  #endif
  reflectedLight.directDiffuse *= directVisibility;
  reflectedLight.directSpecular *= glossVisibility;

  // Approximate the paving as a diffuse lower hemisphere. Three supplies the
  // camera-facing normal on either side of a leaf and the mapped normal on bark.
  vec3 streetUp = viewMatrix[1].xyz;
  vec3 pavingLight = ambientLightColor;
  #if NUM_DIR_LIGHTS > 0
    for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
      float incidence = max(dot(streetUp, directionalLights[i].direction), 0.0);
      pavingLight += directionalLights[i].color * incidence * 0.55;
    }
  #endif
  float facingGround = clamp(0.5 - 0.5 * dot(normal, streetUp), 0.0, 1.0);
  float lowerTree = 1.0 - smoothstep(0.13, 0.69, vTreeHeight);
  float contact = smoothstep(0.0, 0.025, vTreeHeight);
  reflectedLight.indirectDiffuse += BRDF_Lambert(diffuseColor.rgb) *
    pavingLight * pavingAlbedo * facingGround * lowerTree * contact;
`

export function receiver(
  material: Material,
  depth: DepthTexture,
  projections: Matrix4[],
  matrix: Matrix4,
  offsets: ReturnType<typeof leafOffset>[],
  grid: { value: number },
  tile: { value: number },
) {
  // Row 2 maps each GLB part to the same z-up, unit-height tree frame.
  const heightAxis = new Vector4(0, 0, 1, 0).applyMatrix4(matrix.clone().transpose())
  const count = projections.length
  const before = material.onBeforeCompile.bind(material)
  const key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer)
    shader.uniforms.treeGrid = grid
    shader.uniforms.treeTile = tile
    shader.uniforms.leafOffsets = offsets[0].uniforms.leafOffsets
    shader.uniforms.treeRays = { value: offsets.map((o) => o.uniforms.worldToShadow.value) }
    shader.uniforms.treeDepth = { value: depth }
    shader.uniforms.treeProjections = { value: projections }
    shader.uniforms.treeHeightAxis = { value: heightAxis }
    shader.uniforms.pavingAlbedo = { value: new Color(ENVIRONS.pavement.pale) }
    // The projection includes part.matrix. Sample after bark displacement and
    // before the instance placement and the camera-relative bend of the city.
    shader.vertexShader =
      `attribute float treeSlot;
      uniform mat4 treeProjections[${count}];
      uniform float treeGrid;
      varying vec3 vTreeShadow;
      flat varying vec2 vTile;
      #if defined(USE_MAP)
        uniform mat3 treeRays[${count}];
        flat varying mat3 worldToShadow;
      #endif
      ` +
      'uniform vec4 treeHeightAxis; varying float vTreeHeight;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `int slot = int(treeSlot);
        float cell = treeGrid > 1.0 ? treeSlot : 0.0;
        vTile = vec2(mod(cell,treeGrid),floor(cell/treeGrid));
        mat4 treeProjection = treeProjections[slot];
        #if defined(USE_MAP)
          worldToShadow = treeRays[slot];
        #endif
        vTreeShadow = 0.5 + 0.5 * (treeProjection * vec4(transformed, 1.0)).xyz;
        vTreeHeight = dot(treeHeightAxis, vec4(transformed, 1.0));
        #include <project_vertex>`,
      )
    shader.fragmentShader =
      `uniform sampler2D leafOffsets;
      uniform float treeGrid, treeTile;
      flat varying vec2 vTile;
      #if defined(USE_MAP)
        flat varying mat3 worldToShadow;
      #endif
      ` +
      'uniform highp sampler2DShadow treeDepth; varying vec3 vTreeShadow;\n' +
      'uniform vec3 pavingAlbedo; varying float vTreeHeight;\n' +
      shader.fragmentShader.replace('#include <lights_fragment_end>', shade)
  }
  material.customProgramCacheKey = () => key + '|tree-shadow-' + count
  material.needsUpdate = true
}
