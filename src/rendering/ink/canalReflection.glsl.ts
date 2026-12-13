import { Color } from 'three'
import { PALETTE } from '../../chroma/palette.ts'
import { TUNING } from '../tuning.ts'

const { ior } = TUNING.water
const reflectance = ((ior - 1) / (ior + 1)) ** 2
const rgb = (paint: string) => `vec3(${new Color(paint).toArray().join(',')})`

// Reuse the paint pass for reflections rather than rendering every copy of
// the city again. Off-screen rays see the sky gradient, in the habitat they
// can also see the existing sky target at the ray's vanishing point.
export const canalReflection = /* glsl */ `
  bool isCanal(float tag) { return abs(tag - 0.5) < 0.01; }

  vec2 canalUV(vec3 p) {
    vec2 extent = vec2(inverseProjection[0][0], inverseProjection[1][1]);
    return 0.5 - 0.5 * p.xy / (p.z * extent);
  }

  float canalEdge(vec2 uv) {
    vec2 edge = min(uv, 1.0 - uv);
    return smoothstep(0.0, 0.06, min(edge.x, edge.y));
  }

  vec3 reflectCanal(vec3 body, vec3 n) {
    vec4 view = inverseProjection * vec4(vUv * 2.0 - 1.0, texture2D(tDepth, vUv).r * 2.0 - 1.0, 1.0);
    vec3 start = view.xyz / view.w;
    vec3 incident = normalize(start);
    vec3 ray = reflect(incident, n);
    float facing = clamp(-dot(n, incident), 0.0, 1.0);
    float fresnel = mix(${reflectance}, 1.0, pow(1.0 - facing, 5.0));
    vec3 sky = mix(${rgb(PALETTE.islandBreeze)}, ${rgb(PALETTE.navyBlue)}, facing);
    if (hazeRange.y > 0.0 && ray.z < -0.01) {
      vec2 beyond = canalUV(ray);
      sky = mix(sky, texture2D(tSky, beyond).rgb, canalEdge(beyond));
    }

    // Geometrically spaced samples keep contact with nearby hulls but reach
    // across the canal. Reject reflections of water and foreground silhouettes.
    float travel = 0.08;
    if (start.z > -65.0 && facing < 0.92) {
      for (int i = 0; i < 15; ++i) {
        vec3 p = start + ray * travel;
        if (p.z > -0.05) break;
        vec2 at = canalUV(p);
        float edge = canalEdge(at);
        if (edge <= 0.0) break;
        float depth = texture2D(tDepth, at).r * 2.0 - 1.0;
        float sceneDistance = 1.0 / (inverseProjection[2][3] * depth + inverseProjection[3][3]);
        float behind = -p.z - sceneDistance;
        if (behind > 0.005 && behind < travel * 0.42 + 0.12 && !isCanal(texture2D(tNormal, at).a)) {
          sky = mix(sky, texture2D(tColor, at).rgb, edge * (1.0 - smoothstep(35.0, 65.0, -start.z)));
          break;
        }
        travel *= 1.55;
      }
    }
    return mix(body, sky, 0.86 * fresnel);
  }
`
