// Sky dome shader. On the flat street and the Stanford torus: outer space, a flat sun disc,
// cel-shaded clouds, and below the horizon the land beyond the city. In an O'Neill cylinder: the
// cylinder's own far wall and glass end. Colours arrive as linear three.js Colors; the ink pass
// converts to sRGB.
import { VISTA } from '../../physics/vista.ts'
import { ENDCAP, FIRMAMENT, HINTERLAND } from '../../chroma/gamut.ts'
import { celestial } from './celestial.glsl.ts'
import { endcap } from './endcap.glsl.ts'
import { hinterland } from './hinterland.glsl.ts'
import { ocean } from './ocean.glsl.ts'
import { declared } from './pigmentUniforms.ts'

export const vertex = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    // The dome is centred on the camera, so a local position is a view direction.
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const fragment = /* glsl */ `
  ${declared(FIRMAMENT, HINTERLAND, ENDCAP)}
  uniform vec3 zenith;
  uniform vec3 horizon;
  uniform vec3 overcast;
  uniform vec3 sun;
  uniform vec3 cloudLit;
  uniform vec3 cloudShade;
  uniform vec3 ink;
  uniform vec3 sunDirection;
  uniform float coverage; // 0 clear … 1 overcast
  uniform float time;
  uniform float habitat;  // 0 flat street, 1 Stanford torus, 2 O'Neill cylinder
  uniform vec2 mallAxis;  // the mall's direction in world xz
  uniform float tubeRadius;
  uniform float astride;  // metres the viewer stands across from the mall's axis
  varying vec3 vDirection;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float hash3(vec3 p) {
    return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float sum = 0.0, amplitude = 0.5;
    for (int i = 0; i < 5; i++) {
      sum += amplitude * noise(p);
      p = p * 2.03 + 17.1;
      amplitude *= 0.5;
    }
    return sum;
  }
  float noise3(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    vec2 n = vec2(1.0, 0.0);
    return mix(mix(mix(hash3(i), hash3(i + n.xyy), f.x), mix(hash3(i + n.yxy), hash3(i + n.xxy), f.x), f.y),
               mix(mix(hash3(i + n.yyx), hash3(i + n.xyx), f.x), mix(hash3(i + n.yxx), hash3(i + n.xxx), f.x), f.y),
               f.z);
  }
  float fbm3(vec3 p) {
    float sum = 0.0, amplitude = 0.5;
    for (int i = 0; i < 4; i++) {
      sum += amplitude * noise3(p);
      p = p * 2.03 + 17.1;
      amplitude *= 0.5;
    }
    return sum;
  }
  ${celestial}
  ${ocean}
  ${hinterland}
  ${endcap}

  // The open sky: space, greyed by cloud cover, with the printed sun and inked clouds over it.
  vec3 heavens(vec3 d) {
    // A low exponent keeps the warm band thin at the horizon, so most of the dome is deep space.
    vec3 color = celestial(d, pow(max(d.y, 0.0), 0.6));
    color = mix(color, overcast, coverage * 0.9);

    // Flat disc (about 2° across) with one narrow halo ring, like a printed sun.
    float facing = dot(d, sunDirection);
    float visible = 1.0 - coverage;
    color = mix(color, mix(color, sun, 0.22), step(0.9982, facing) * visible);
    color = mix(color, sun, step(0.99985, facing) * visible);

    // Clouds lie on a flat layer overhead: project the view ray onto it, so
    // they shrink and crowd towards the horizon. Fading out below 5° hides the
    // stretched projection there.
    vec2 layer = d.xz / max(d.y, 0.05) * 1.2 + vec2(time * 0.012, time * 0.004);
    float density = fbm(layer);
    float threshold = mix(1.05, 0.3, coverage);
    float cloud = step(threshold, density) * smoothstep(0.0, 0.09, d.y);
    // Two tones: thick cores take the shaded underside colour.
    vec3 cloudColor = mix(cloudLit, cloudShade, step(threshold + 0.14, density));
    color = mix(color, cloudColor, cloud);

    // Ink the cloud rims so they match the traced buildings. fwidth keeps the
    // line a constant width on screen wherever the layer is foreshortened.
    float rim = 1.0 - smoothstep(0.0, 1.6 * fwidth(density), abs(density - threshold));
    return mix(color, ink, 0.85 * rim * smoothstep(0.0, 0.09, d.y));
  }

  // The flat street's surroundings: the ground plane past the slab, meeting the sky in haze.
  vec3 plain(vec3 d, vec3 sky) {
    vec2 p = cameraPosition.xz + d.xz * cameraPosition.y / max(-d.y, 1e-4);
    vec3 land = hinterland(vec3(p, 0.0), p, 0.0, length(max(abs(p) - ${VISTA.slab}.0, 0.0)));
    return mix(sky, land, smoothstep(0.0, 0.03, -d.y));
  }

  void main() {
    vec3 d = normalize(vDirection);
    vec3 color;
    if (habitat > 1.5) {
      color = interior(d);
    } else {
      color = heavens(d);
      if (habitat < 0.5 && d.y < 0.0) color = plain(d, color);
    }

    // Half a step of noise breaks the 8-bit banding rings in the wide gradient.
    color += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;

    gl_FragColor = vec4(color, 1.0);
  }
`
