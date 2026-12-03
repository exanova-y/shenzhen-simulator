// Sky dome shader: blue gradient, a flat sun disc and cel-shaded clouds.
// Colours arrive as linear three.js Colors; the ink pass converts to sRGB.

export const vertex = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    // The dome is centred on the camera, so a local position is a view direction.
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const fragment = /* glsl */ `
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
  varying vec3 vDirection;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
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

  void main() {
    vec3 d = normalize(vDirection);
    float up = max(d.y, 0.0);

    // A low exponent keeps the pale band thin at the horizon, so most of the
    // upper sky is the deep zenith blue: looking up shows the bluest blue.
    vec3 color = mix(horizon, zenith, pow(up, 0.45));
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
    color = mix(color, ink, 0.85 * rim * smoothstep(0.0, 0.09, d.y));

    // Half a step of noise breaks the 8-bit banding rings in the wide gradient.
    color += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;

    gl_FragColor = vec4(color, 1.0);
  }
`
