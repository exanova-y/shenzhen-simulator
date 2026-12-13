import { MeshNormalMaterial, MeshPhongMaterial } from 'three'
import { CHROMA, HINTERLAND } from '../../chroma/gamut.ts'
import { TUNING } from '../tuning.ts'
import { displacementFade, waveMaps } from '../waveMaps.ts'

export const waveClock = { value: 0 }

const { fade, ripple } = TUNING.water
const number = (value: number) => `float(${value})`
const samplers = waveMaps.map((_, i) => `uniform sampler2D wave${i};`).join('\n')
const shared = /* glsl */ `
  ${samplers}
  uniform float waveTime;
  varying vec2 canalPosition;
  varying vec3 canalView;
  varying float waveContinuity;
`

// Each sample packs a signed height and both derivatives. Moving the coordinates
// instead of the pixels keeps the four textures and their mip chains immutable.
const coords = waveMaps.map(
  ({ span, velocity: [x, z] }) => `(canalPosition - vec2(${x}, ${z}) * waveTime) / ${number(span)}`,
)
const displacement = waveMaps
  .slice(0, 2)
  .map(
    ({ height }, i) =>
      `(textureLod(wave${i}, ${coords[i]}, 0.0).r * 2.0 - 1.0) * ${number(height)}`,
  )
  .join(' + ')

const vertex = /* glsl */ `
  vec3 still = (modelMatrix * vec4(position, 1.0)).xyz;
  canalPosition = still.xz;
  // The two copies sample different wave phases at the street ends. Settle
  // every triangle crossing the cut (the 0.4 m grid diagonal is 0.566 m).
  waveContinuity = 1.0;
  #ifdef STREET_CELL
    if (bendOn > 0.5) waveContinuity = smoothstep(0.6, 1.4, streetEndDistance(canalPosition));
  #endif
  float range = distance(still, cameraPosition);
  float lift = 0.0;
  if (waveWeight > 0.0 && range < ${number(displacementFade[1])}) {
    float weight = 1.0 - smoothstep(${displacementFade.map(number).join(', ')}, range);
    lift = (${displacement}) * weight * waveWeight * ${number(ripple)};
    lift *= waveContinuity;
    transformed.z += lift;
  }
  #include <project_vertex>
  // Recover the smooth underlying bend. The packed slopes already include
  // the long waves, so the displaced triangles must not tilt the normals twice.
  canalView = mvPosition.xyz - viewMatrix[1].xyz * lift;
`

// Explicit gradients allow the far branch to skip the texture reads while
// retaining mip filtering at grazing angles and across distance thresholds.
const gradients = waveMaps
  .map(
    ({ span, slope }, i) =>
      `(textureGrad(wave${i}, ${coords[i]}, dx / ${number(span)}, dz / ${number(span)}).gb * 2.0 - 1.0) * ${number(slope)}`,
  )
  .join(' +\n      ')
const fragment = /* glsl */ `
  vec2 dx = dFdx(canalPosition), dz = dFdy(canalPosition);
  float range = length(canalView);
  normal = normalize(cross(dFdx(canalView), dFdy(canalView)));
  if (range < ${number(fade[1])}) {
    vec2 slope = ${gradients};
    slope *= ${number(ripple)} * (1.0 - smoothstep(${fade.map(number).join(', ')}, range));
    normal = normalize(normal - mat3(viewMatrix) * vec3(slope.x, 0.0, slope.y) * waveContinuity);
  }
`

// The paint and normal passes must displace exactly the same vertices.
// Keep the project chunk so curvature.ts can wrap the result around the habitat.
function wavesOn(material: MeshNormalMaterial | MeshPhongMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.waveTime = waveClock
    waveMaps.forEach(({ map }, i) => {
      shader.uniforms[`wave${i}`] = { value: map }
    })
    shader.vertexShader =
      shared +
      'attribute float waveWeight;\n' +
      shader.vertexShader.replace('#include <project_vertex>', vertex)
    shader.fragmentShader =
      shared + shader.fragmentShader.replace('#include <normal_fragment_maps>', fragment)
    if (material instanceof MeshNormalMaterial) {
      shader.fragmentShader = shader.fragmentShader.replace(
        'gl_FragColor.a = 1.0;',
        'gl_FragColor.a = 0.5;',
      )
    }
  }
  material.customProgramCacheKey = () => 'canal-height-maps'
  return material
}

export const canalPaint = wavesOn(
  new MeshPhongMaterial({
    name: 'Canal water',
    // The bed shows through by rendering.json water.opacity. The ink pass lays the reflected sky
    // and banks over the result (canalReflection.glsl.ts).
    transparent: true,
    opacity: TUNING.water.opacity,
    color: CHROMA.waterScene.surface,
    specular: HINTERLAND.glint,
    shininess: 220,
  }),
)
export const canalNormals = wavesOn(new MeshNormalMaterial())
