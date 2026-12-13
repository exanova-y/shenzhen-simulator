// Outer space as the sky dome shows it: a dusk gradient, twinkling stars, a nebula band, and three
// photographs hung in it: the full moon, Saturn and a marbled gas dwarf (public/textures/sky).
// Paints are the FIRMAMENT group (chroma/environs.ts). Needs hash3, noise, fbm, ink, time, mallAxis.

// The sky behind the photographs: false is the daytime blue gradient (zenith, horizon), true the
// starry outer space (FIRMAMENT space*, stars, a nebula band). The photographs hang in either.
const OUTER_SPACE = true

export const celestial = /* glsl */ `
  uniform sampler2D moonImage;
  uniform sampler2D saturnImage;
  uniform sampler2D marbleImage;
  // How solid each photograph is over the drawing: the pale moon most, Saturn's saturated false
  // colour and the marble less, so they sit in the drawn sky.
  const float MOON = 0.8;
  const float SATURN = 0.65;
  const float MARBLE = 0.6;

  // One star to a cell of a grid laid through the unit sphere; half the cells are empty.
  // Returns its brightness and, in tint, where it sits between warm and cool.
  float stars(vec3 d, float cells, float size, out float tint) {
    vec3 p = d * cells;
    vec3 cell = floor(p);
    vec3 q = p - (cell + 0.25 + 0.5 * vec3(hash3(cell), hash3(cell + 11.3), hash3(cell + 23.7)));
    vec3 e1 = normalize(cross(d, vec3(0.31, 0.9, 0.3)));
    vec2 l = vec2(dot(q, e1), dot(q, cross(d, e1)));
    float r = size * mix(0.45, 1.0, hash3(cell + 5.1));
    float core = 1.0 - smoothstep(r * 0.5, r, length(l));
    // A four-point glint, the drawn sparkle of a star on a card.
    float glint = (1.0 - smoothstep(0.0, r * 4.5, length(l)))
                * (1.0 - smoothstep(0.0, r * r * 0.5, abs(l.x * l.y)));
    float twinkle = 0.72 + 0.28 * sin(time * (0.8 + 2.4 * hash3(cell + 2.2)) + 40.0 * hash3(cell + 9.9));
    tint = hash3(cell + 7.7);
    return max(core, 0.75 * glint) * twinkle * step(0.5, hash3(cell + 3.3));
  }

  // An image laid on a plane at point p (x right, y up), centred on at: w from its centre to either
  // side, its height its width times aspect. Where it is transparent (the space keyed out round
  // it) base shows through. The end windows (endcap.glsl.ts) lay them on the glass. Opacity below 1
  // lets the drawn sky through the photograph too, so a photograph does not sit on the drawing
  // like a sticker.
  vec3 pasted(vec3 base, vec2 p, vec2 at, float w, float aspect, sampler2D image, float opacity) {
    vec2 uv = vec2(0.5 + 0.5 * (p.x - at.x) / w, 0.5 + 0.5 * (p.y - at.y) / (w * aspect));
    // Sampled everywhere and masked after, so the texture's mip level is not upset at the edge.
    vec4 texel = texture2D(image, clamp(uv, 0.0, 1.0));
    float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
    return mix(base, texel.rgb, texel.a * inside * opacity);
  }

  // A photograph hung in the sky, centred on unit direction c, upright and the right way round,
  // w radians from its centre to either side.
  vec3 picture(vec3 base, vec3 d, vec3 c, float w, float aspect, sampler2D image, float opacity) {
    if (dot(d, c) < 0.6) return base;
    vec3 e1 = normalize(cross(vec3(0.0, 1.0, 0.0), c)); // to the viewer's left
    return pasted(base, vec2(-dot(d, e1), dot(d, cross(c, e1))), vec2(0.0), w, aspect, image, opacity);
  }

  // The direction e radians above the horizon and o radians to the side of the mall's
  // direction (turn 0) or its reverse (turn 1).
  vec3 toward(float turn, float e, float o) {
    vec2 a = mallAxis * (1.0 - 2.0 * turn);
    return normalize(vec3(a.x - a.y * o, tan(e), a.y + a.x * o));
  }

  /**
   * The sky in direction d (OUTER_SPACE: the blue day or starry space). up (0 horizon … 1
   * overhead) picks the gradient and how many stars show through its glow; the caller gives it, since through the cylinder's end window "up" is
   * measured across the glass and not from the horizon. This is the drawing alone; celestial()
   * hangs the photographs in it.
   */
  vec3 space(vec3 d, float up) {
    up = clamp(up, 0.0, 1.0);
    // The blue's own curve: callers pass up as (height)^0.6, the gradient wants (height)^0.45, so
    // the pale band stays thin at the horizon and most of the dome is the deep zenith blue.
    if (${!OUTER_SPACE}) return mix(horizon, zenith, pow(up, 0.75));
    vec3 color = mix(spaceLow, spaceMid, smoothstep(0.0, 0.2, up));
    color = mix(color, spaceHigh, smoothstep(0.2, 0.5, up));
    color = mix(color, spaceDeep, smoothstep(0.5, 1.0, up));
    float band = exp(-9.0 * pow(dot(d, vec3(0.5, 0.6, -0.62)), 2.0));
    color = mix(color, nebula, 0.4 * band * fbm(d.xz * 4.0 + d.y * 3.0) * smoothstep(0.1, 0.5, up));

    float seen = smoothstep(0.0, 0.03, up) * mix(0.45, 1.0, smoothstep(0.0, 0.35, up));
    float tint;
    float bright = stars(d, 34.0, 0.05, tint);
    color = mix(color, mix(starWarm, starCool, tint), bright * seen);
    bright = stars(d, 90.0, 0.075, tint);
    return mix(color, mix(starWarm, starCool, tint), 0.8 * bright * seen);
  }

  /** The drawn sky in direction d with the photographs hung in it. */
  vec3 celestial(vec3 d, float up) {
    vec3 color = space(d, up);
    // Open sky (the flat street, the torus): Saturn large down the mall, its rings well clear of
    // the globe; the moon the other way; the marbled planet high overhead to one side.
    color = picture(color, d, toward(0.0, 0.3, -0.12), 0.3, 816.0 / 1024.0, saturnImage, SATURN);
    color = picture(color, d, toward(1.0, 0.2, 0.05), 0.045, 1.0, moonImage, MOON);
    return picture(color, d, normalize(vec3(mallAxis.y, 1.1, -mallAxis.x) + 0.5 * vec3(mallAxis.x, 0.0, mallAxis.y)),
                   0.14, 1.0, marbleImage, MARBLE);
  }
`
