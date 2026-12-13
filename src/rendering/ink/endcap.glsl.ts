// The inside of an O'Neill cylinder past the drawn city: its wall carrying the hinterland, and the
// glass end with space behind and a white star burning at its hub. No frames or glazing bars: the
// glass is taken as seamless, so nothing rules a grid over the stars. Paints are the ENDCAP group
// (chroma/cosmos.ts). Needs celestial(), hinterland(), mallAxis, tubeRadius.
import { VISTA } from '../../physics/vista.ts'

// The hub star's flare, as fall-off rates per radian from its centre: a hard core, a wide halo, and
// a cross of two thin beams, the level one reaching further than the upright one.
// The photograph seen through each end window (public/textures/sky/pismis24.jpg): its width over
// its height. The window's disc is fitted to the photograph's width, so it fills the glass edge to
// edge and loses only the top and bottom of the picture.
const NEBULA_ASPECT = 1159 / 1600
const NEBULA_OPACITY = 0.2 // of the pismis24 photograph over the drawn space; 1 is the photograph alone
// How solid each planet photograph is in the end windows, 0 (gone) … 1 (the photograph alone). The
// open sky's planets keep their own in celestial.glsl.ts (MOON, SATURN, MARBLE).
const PLANET_OPACITY = { saturn: 0.1, moon: 0.5, marble: 0.1 }
// Largest patchwork tiles round the cylinder (hinterland.glsl.ts): six of 256 m is 1536 m, the
// 1508 m way round stretched by 2 %, so the tiling closes on itself overhead.
const LAP = 6
// Metres the star hangs below the window's centre: low enough that its glare sits under the
// nebula's bright cluster rather than on it, and nearer the eye line looking down the mall.
const STAR_DROP = 30
const FLARE = { core: 70, halo: 8, thin: 260, level: 4.5, upright: 7 }

export const endcap = /* glsl */ `
  uniform sampler2D nebulaImage;

  /**
   * What the sight line d meets. The bend (curvature.ts) draws the viewer's own ground point where
   * it is and rolls the street round an axis tubeRadius overhead, so in drawn space the viewer
   * stands cameraPosition.y up from the bottom of a straight tube: a ray against a circle, then
   * whichever comes first of the wall and the end.
   */
  vec3 interior(vec3 d) {
    float R = tubeRadius;
    vec2 o = vec2(0.0, cameraPosition.y - R);
    vec2 v = vec2(dot(d.xz, vec2(-mallAxis.y, mallAxis.x)), d.y);
    float along = dot(d.xz, mallAxis);
    float a = max(dot(v, v), 1e-6), b = dot(o, v), c = dot(o, o) - R * R;
    float t = (-b + sqrt(max(b * b - a * c, 0.0))) / a;
    float s = t * along;
    // The star at each end, a little below the hub. Its flare is laid over land and glass alike, measured in
    // angle from the star, so the beams cross the whole view and not just the window.
    vec3 hubward = normalize(vec3(mallAxis.x * sign(along), (-o.y - ${STAR_DROP}.0) / ${VISTA.endcap}.0, mallAxis.y * sign(along)));
    vec2 off = vec2(dot(d.xz, vec2(-mallAxis.y, mallAxis.x)), d.y - hubward.y) * step(0.0, dot(d, hubward));
    float flare = exp(-${FLARE.core}.0 * length(off)) + 0.3 * exp(-${FLARE.halo}.0 * length(off))
                + 0.8 * exp(-${FLARE.thin}.0 * abs(off.y) - ${FLARE.level} * abs(off.x))
                + 0.8 * exp(-${FLARE.thin}.0 * abs(off.x) - ${FLARE.upright}.0 * abs(off.y));
    vec3 spill = hub * flare * step(0.0, dot(d, hubward));

    if (abs(s) < ${VISTA.endcap}.0) {
      vec2 hit = o + t * v;
      // Metres round the wall from the mall's axis: the city is the strip ${VISTA.slab} m either side.
      float arc = atan(hit.x, -hit.y) * R + astride;
      arc -= 6.2831853 * R * floor(arc / (6.2831853 * R) + 0.5);
      float beside = abs(arc) - ${VISTA.slab}.0, beyond = abs(s) - ${VISTA.city}.0;
      float afield = length(max(vec2(beside, beyond), 0.0));
      // Round the wall the land is a closed loop: the coast and islands are drawn from the point
      // in space, which has no seam, and the patchwork from the arc scaled to a whole lap of tiles.
      // Toward the glass the land and water fade into the drawn sky, and the window's rim carries
      // the same drawing on, so nothing marks where the wall stops and the glass begins. Each is
      // shaded only where it shows: most pixels are one or the other, and both are costly.
      float last = smoothstep(0.5 * ${VISTA.endcap}.0, ${VISTA.endcap}.0, abs(s));
      // (fwidth in hinterland is undefined where neighbouring pixels branch apart; there its weight
      // is all but nil, so nothing shows.)
      vec3 land = vec3(0.0), drawn = vec3(0.0);
      if (last < 1.0) land = hinterland(vec3(hit, s), vec2(arc * ${LAP * 256}.0 / (6.2831853 * R), s), ${LAP}.0, afield);
      if (last > 0.0) drawn = space(d, mix(0.04, 0.8, 0.5 + 0.5 * hit.y / R));
      return mix(land, drawn, last) + spill;
    }

    vec2 hit = (o + v * ${VISTA.endcap}.0 / max(abs(along), 1e-5)) / R;
    // Through the glass, the nebula: the star cluster high in the window, the gas below. The far
    // end shows it mirrored, so the two windows are not one picture seen twice.
    vec2 frame = vec2(0.5 + 0.5 * hit.x * sign(along), 0.5 + 0.5 * hit.y * ${NEBULA_ASPECT});
    // The photograph over the drawn space, as solid as NEBULA_OPACITY (whole at 1).
    vec3 sky = space(d, mix(0.04, 0.8, 0.5 + 0.5 * hit.y));
    vec3 color = mix(sky, texture2D(nebulaImage, frame).rgb, ${NEBULA_OPACITY.toFixed(2)});
    // In front of the nebula, laid on the glass (x across it, y up, 1 at its rim) and kept off the
    // hub star at its centre: Saturn the width of the far window, so its rings read; the
    // moon and the marbled planet in the near one.
    vec2 glass = vec2(hit.x * sign(along), hit.y);
    if (along > 0.0) {
      color = pasted(color, glass, vec2(-0.08, 0.3), 1.0, 816.0 / 1024.0, saturnImage, ${PLANET_OPACITY.saturn.toFixed(2)});
    } else {
      color = pasted(color, glass, vec2(0.42, 0.48), 0.2, 1.0, moonImage, ${PLANET_OPACITY.moon.toFixed(2)});
      color = pasted(color, glass, vec2(-0.42, 0.3), 0.36, 1.0, marbleImage, ${PLANET_OPACITY.marble.toFixed(2)});
    }
    // The drawing over the photograph: whole at the rim, where the land has faded into it, thinning
    // toward the middle so the nebula and the planets come through.
    float rim = length(hit);
    color = mix(color, sky, smoothstep(0.3, 1.0, rim)); // the same drawing, shaded once
    // Glass lit from inside: a faint warm milk at its foot only, so the photograph reads; none at
    // the rim itself, which must match the land beside it.
    float milk = mix(0.22, 0.0, smoothstep(-0.95, -0.4, hit.y)) * (1.0 - smoothstep(0.85, 1.0, rim));
    return mix(color, mix(glassDawn, glassDusk, smoothstep(-0.8, 0.5, hit.y)), milk) + spill;
  }
`
