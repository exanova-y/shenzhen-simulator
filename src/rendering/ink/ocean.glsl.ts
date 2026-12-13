// Open water on the backdrop, after the ocean planet in Interstellar: a dark slate sea in low
// gold light, chop that resolves as it is approached, one great wave standing in mist. Paints are
// in the HINTERLAND group (chroma/cosmos.ts). Needs noise3, time.

import { waveMaps } from '../waveMaps.ts'

// Fit a whole number of repeats round the 1536 m lap of the cylinder's chart
// (endcap.glsl.ts), so the waves meet themselves overhead.
const GREAT_WAVE = 384
const repeats = [2, 6, 16, 48]
export const oceanUniforms = Object.fromEntries(
  waveMaps.map(({ map }, i) => ['swell' + i, { value: map }]),
)

// Stretch the canal maps to open-sea scale. Deep-water phase speed scales
// with the square root of wavelength. The packed slope is already dimensionless.
const tilt = waveMaps
  .map(({ span, velocity, slope, map }, i) => {
    const width = 1536 / (repeats[i] ?? 48)
    const [x, y] = velocity.map((speed) => speed * Math.sqrt(width / span))
    return `swell(swell${i}, g - vec2(${x}, ${y}) * time, grain, ${width}.0, ${map.image.width}.0) * ${slope}`
  })
  .join(' +\n      ')

export const ocean = /* glsl */ `
  ${waveMaps.map((_, i) => 'uniform sampler2D swell' + i + ';').join('\n  ')}
  // Grain is metres per pixel. Choose the mip explicitly because chart
  // coordinates wrap at the seam and adjacent pixels can hit the end window.
  float swell(sampler2D waves, vec2 p, float grain, float span, float size) {
    float lod = log2(max(1.0, grain * size / span));
    return textureLod(waves, p / span, lod).b * 2.0 - 1.0;
  }

  /**
   * The sea at q (continuous space) and g (flat chart, metres), offshore metres out from the
   * coast. Shaded, not cel-flat: the light is the star at the cylinder's hub, low along the
   * mall, so a facet is lit by how far it tilts that way, and the steepest carry gold glints.
   */
  vec3 ocean(vec3 q, vec2 g, float grain, float offshore) {
    float tilt = ${tilt};
    float lit = clamp(0.5 + 2.4 * tilt, 0.0, 1.0);
    vec3 body = mix(sea, abyss, smoothstep(40.0, 400.0, offshore));
    vec3 color = mix(0.7 * body, mix(body, shallows, 0.5), lit);
    color = mix(color, shallows, 0.5 * (1.0 - smoothstep(0.0, 70.0, offshore)));
    color += 0.55 * glint * pow(lit, 7.0) * (1.0 - smoothstep(1.0, 9.0, grain));

    // The great wave: a wall of water every ${GREAT_WAVE} m, dark on its face, spray torn from its crest.
    float wall = sin(6.2831853 * (g.x / ${GREAT_WAVE}.0 + 0.004 * time) + 2.0 * noise3(q / 220.0));
    color = mix(color, 0.75 * abyss, 0.45 * smoothstep(0.1, 0.9, wall));
    color = mix(color, spray, 0.7 * smoothstep(0.88, 1.0, wall) * noise3(q / 18.0 + 5.0));
    // Sea mist takes whatever is far enough to have lost its chop.
    return mix(color, spray, 0.38 * smoothstep(2.0, 18.0, grain));
  }
`
