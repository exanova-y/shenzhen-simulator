// The land beyond the city, painted on the backdrop: farmland, a beach, sea deepening with distance,
// islands. Paints are the HINTERLAND group (chroma/cosmos.ts). Needs hash, fbm3, ocean().
import { VISTA } from '../../physics/vista.ts'

// Metres: the side of the largest tile, and how many times it may halve (256 m down to 8 m).
const TILE = 256
const HALVINGS = 5

export const hinterland = /* glsl */ `
  /**
   * A patchwork built by recursion, as tiles merge in 2048: a tile is either one field or four
   * tiles of half the side, each again a field or four. A field takes a paint of its own, mixed
   * half-and-half into its parent's, so a tile's four quarters average out near what the tile
   * shows when it is too far off to be seen divided; the recursion stops where a tile would be
   * under a few pixels (grain is metres per pixel), which is the level of detail. A whole field
   * is ruled with crop rows. lap is how many largest tiles go round the cylinder (0 on flat
   * ground), so the pattern meets itself overhead. lane comes back 1 on the lanes between tiles.
   */
  vec3 patchwork(vec2 g, float lap, float grain, vec3 base, vec3 a, vec3 b, vec3 c, out float lane) {
    float side = ${TILE}.0;
    vec3 color = base;
    lane = 0.0;
    for (int i = 0; i <= ${HALVINGS}; i++) {
      float seen = 1.0 - smoothstep(side / 14.0, side / 5.0, grain);
      if (seen <= 0.0) break;
      vec2 cell = floor(g / side);
      if (lap > 0.0) cell.x = mod(cell.x, lap * ${TILE}.0 / side);
      vec2 key = cell + side;
      float pick = hash(key);
      color = mix(color, pick < 0.34 ? a : pick < 0.67 ? b : c, 0.5 * seen);
      vec2 inset = min(fract(g / side), 1.0 - fract(g / side)) * side;
      float width = 0.5 + side / 100.0;
      lane = max(lane, seen * (1.0 - smoothstep(width, width + grain, min(inset.x, inset.y))));
      if (hash(key + 3.7) > 0.7 || i == ${HALVINGS}) {
        float pitch = max(side / 14.0, 1.6);
        float row = step(0.5, fract((hash(key + 9.1) < 0.5 ? g.x : g.y) / pitch));
        return color * (1.0 - 0.13 * row * seen * (1.0 - smoothstep(pitch / 5.0, pitch / 1.5, grain)));
      }
      side *= 0.5;
    }
    return color;
  }

  /**
   * q: where on the land, in a space the land is continuous in (round a cylinder it closes on
   * itself, so no seam overhead); the coastline and islands are drawn from it. g: the same place
   * on a flat chart in metres, for the patchwork. s: metres out from the city's edge.
   */
  vec3 hinterland(vec3 q, vec2 g, float lap, float s) {
    float grain = length(fwidth(q));
    float coarse = 1.0 - smoothstep(12.0, 60.0, grain);
    float lane;
    vec3 grass = mix(meadowNear, meadowFar, smoothstep(0.0, ${VISTA.meadow}.0, s));
    grass = patchwork(g, lap, grain, grass, cropLeaf, cropStraw, cropSage, lane);
    grass = mix(grass, copse, 0.7 * lane);

    // The shore wanders 50 m either side of where the farmland ends.
    float offshore = s - ${VISTA.meadow}.0 - 100.0 * (fbm3(q / 170.0) - 0.5);
    float edge = fwidth(offshore);
    // Open water is not tiled: ocean.glsl.ts.
    vec3 water = ocean(q, g, grain, offshore);
    vec3 color = mix(grass, strand, smoothstep(-16.0 - edge, -16.0 + edge, offshore));
    color = mix(color, water, smoothstep(-edge, edge, offshore));

    // Islands: where a slow noise rises above the sea, away from the mainland's shallows.
    float rise = fbm3(q / 120.0 + 13.0) - 0.6 + 0.08 * smoothstep(60.0, 200.0, offshore);
    rise = min(rise, (offshore - 70.0) / 400.0);
    float shoal = fwidth(rise);
    color = mix(color, shallows, coarse * smoothstep(-0.05, -0.01, rise));
    color = mix(color, strand, coarse * smoothstep(-shoal, shoal, rise));
    // Plain islands: grass over sand with a darker crown inland, no fields and no ink line.
    color = mix(color, island, coarse * smoothstep(-shoal, shoal, rise - 0.02));
    return mix(color, islandCrown, coarse * smoothstep(-shoal, shoal, rise - 0.075));
  }
`
