// Full-screen shader that traces ink lines over the painted scene.

import { NO_GLOW } from './foliageGlow.ts'
import { canalReflection } from './canalReflection.glsl.ts'
import { planterLight } from './planterLight.glsl.ts'

export const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

export const fragment = /* glsl */ `
  uniform sampler2D tColor;
  uniform sampler2D tDepth;
  uniform sampler2D tNormal;
  uniform vec2 resolution;
  uniform float stroke; // line half-width in device pixels
  uniform vec3 ink;
  uniform mat4 inverseProjection;
  uniform sampler2D tSky; // the sky alone, which distant things dissolve into
  uniform vec2 hazeRange; // metres where the fade begins and is complete; (0, 0) for none
  uniform vec3 aura;      // the light foliage gives off
  varying vec2 vUv;

  bool skipsGlow(float tag) {
    return abs(tag - ${NO_GLOW}) < 0.005;
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  // 1 − depth is affine in 1/z, and 1/z is linear across any plane in screen
  // space. Its second difference is therefore zero on flat ground and walls at
  // every viewing angle, and non-zero only at creases and silhouettes.
  float inverseDepth(vec2 uv) {
    return 1.0 - texture2D(tDepth, uv).r;
  }
  vec3 normalAt(vec2 uv) {
    return texture2D(tNormal, uv).rgb * 2.0 - 1.0;
  }

  ${canalReflection}
  ${planterLight}

  void main() {
    vec2 pixel = vUv * resolution;
    vec2 texel = 1.0 / resolution;

    // A hand does not draw a ruler line: drift the trace by a slow noise and
    // let the pen pressure vary along it. The fill is not drifted, so lines
    // sit slightly off the colour edges, as in a hand-inked print.
    vec2 drift = vec2(noise(pixel / (70.0 * stroke)), noise(pixel / (70.0 * stroke) + 31.7)) - 0.5;
    vec2 uv = vUv + drift * texel * stroke * 2.2;
    float pressure = mix(0.65, 1.35, noise(pixel / (45.0 * stroke) + 7.3));
    vec2 dx = vec2(texel.x, 0.0) * stroke * pressure;
    vec2 dy = vec2(0.0, texel.y) * stroke * pressure;

    float c = inverseDepth(uv);
    float l = inverseDepth(uv - dx), r = inverseDepth(uv + dx);
    float d = inverseDepth(uv - dy), u = inverseDepth(uv + dy);
    float curvature = abs(l + r - 2.0 * c) + abs(d + u - 2.0 * c);
    vec3 n = normalAt(uv);
    float bend = 4.0 - dot(n, normalAt(uv - dx)) - dot(n, normalAt(uv + dx))
                     - dot(n, normalAt(uv - dy)) - dot(n, normalAt(uv + dy));
    float normalEdge = smoothstep(0.25, 0.8, bend);

    float depthEdge = smoothstep(0.02, 0.07, curvature / max(max(max(l, r), max(d, u)), 1e-7));

    // Foliage is flagged with alpha 0 in the normal buffer and gets no ink at all: leaves are
    // left as soft paint in their aura (below). The flag is read a stroke out each way as well,
    // or the line a crown's silhouette throws onto whatever is behind it would remain.
    vec4 surface = texture2D(tNormal, vUv);
    float bare = surface.a;
    bare = min(bare, min(texture2D(tNormal, uv - dx).a, texture2D(tNormal, uv + dx).a));
    bare = min(bare, min(texture2D(tNormal, uv - dy).a, texture2D(tNormal, uv + dy).a));
    float line = max(depthEdge, normalEdge) * step(0.1, bare);
    vec3 color = texture2D(tColor, vUv).rgb;
    if (isCanal(surface.a)) color = reflectCanal(color, normalize(surface.rgb * 2.0 - 1.0));
    else if (abs(surface.a - 0.75) < 0.01) color = lightMarble(color, normalize(surface.rgb * 2.0 - 1.0));
    // Faint paper tooth so flat fills do not look digital.
    float tooth = 1.0 - 0.05 * noise(pixel / (1.5 * stroke));
    color *= tooth;
    color = mix(color, ink, line * 0.95);

    // The dream: light bleeds out of whatever is bright (lamps, the hub star, pale glass), and
    // plants stand in a faint aura of their own, the garden being the habitat's other lamp.
    // Twelve taps on a sunflower spiral about 16 strokes wide: a blur soft enough to read as
    // glow, cheap enough to run at 2× resolution. Laid over the ink, so lines soften inside it.
    if (!skipsGlow(surface.a)) {
      vec3 bleed = vec3(0.0);
      float verdure = 0.0;
      for (int i = 0; i < 12; i++) {
        float turn = float(i) * 2.399963;
        vec2 at = vUv + vec2(cos(turn), sin(turn)) * sqrt((float(i) + 0.5) / 12.0) * texel * stroke * 16.0;
        float tag = textureLod(tNormal, at, 0.0).a;
        // Preserve filtered aura edges elsewhere. Only fractional tags could
        // contain the opt-out. Confirm the exact texel to avoid false matches.
        if (tag > 0.0 && tag < 1.0) {
          ivec2 coord = ivec2(clamp(at * resolution, vec2(0.0), resolution - 1.0));
          if (skipsGlow(texelFetch(tNormal, coord, 0).a)) continue;
        }
        vec3 tap = textureLod(tColor, at, 0.0).rgb;
        bleed += tap * smoothstep(0.7, 1.0, max(tap.r, max(tap.g, tap.b)));
        verdure += 1.0 - step(0.1, tag);
      }
      color += 0.45 * bleed / 12.0 + 0.16 * aura * verdure / 12.0;
    }

    // Distance haze, over paint and ink alike: a fade into the sky behind, so
    // that where things stop being drawn there is no edge to see. Measured to
    // the nearest surface around the pixel, so a line drawn just outside a far
    // silhouette, on the sky, fades with the thing it outlines.
    float nearest = 1.0 - max(max(c, max(l, r)), max(d, u));
    if (hazeRange.y > 0.0 && nearest < 1.0) {
      vec4 view = inverseProjection * vec4(vUv * 2.0 - 1.0, nearest * 2.0 - 1.0, 1.0);
      vec3 sky = texture2D(tSky, vUv).rgb * tooth;
      color = mix(color, sky, smoothstep(hazeRange.x, hazeRange.y, length(view.xyz / view.w)));
    }
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`
