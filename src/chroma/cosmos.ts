import { EASTERN, HILLSIDE, METROPOLITAN, PALETTE, SPRING, SUNSET } from './palette.ts'

// Full-size radii in metres for each pair of upright and horizontal rings.
export const BLAST_RADII = { inner: 15, outer: 41 }

// All four rings, from inner edge to outer edge. Add, remove or reorder stops here.
// Use palette names or hex strings, e.g. ['#ff6090', '#ffe680', '#60d0ff'].
const BLAST_RAINBOW: [string, ...string[]] = [
  EASTERN.tangerine,
  EASTERN.apricot,
  SUNSET.lightAutumnGold,
  PALETTE.turquoise,
  PALETTE.islandBreeze,
  EASTERN.periwinkle,
  EASTERN.ultramarine,
]

// What the ink look's sky dome paints: outer space, the land beyond the city, and the O'Neill
// cylinder's glass end. Every colour by name from palette.ts; gathered into CHROMA by gamut.ts.
export const COSMOS = {
  blast: {
    core: EASTERN.rice,
    bloom: EASTERN.violet,
    fringe: EASTERN.lavender,
    rainbow: BLAST_RAINBOW,
  },
  // The ink look's sky is outer space (scene/celestial.glsl.ts). space*: the gradient from a pink
  // glow at the horizon up into the dark, so a daylit street can sit under stars without the sky
  // going black. Each planet has a lit colour, a band striped across it and a night-side shade.
  FIRMAMENT: {
    spaceLow: PALETTE.floraPurple, // was flamingo: too orange a glow under the nebula photograph
    spaceMid: SPRING.indigoPurple,
    spaceHigh: SPRING.Violet,
    spaceDeep: SPRING.steelBlue,
    starWarm: SPRING.sandstone,
    starCool: SPRING.sky2,
    nebula: PALETTE.floraPurple,
    giant: SUNSET.lightAutumnGold,
    giantBand: SUNSET.lightOrangeSpice,
    giantShade: SUNSET.darkViolet,
    giantRing: PALETTE.pale,
    ember: PALETTE.flamingo,
    emberBand: PALETTE.red,
    emberShade: PALETTE.brown,
    moon: PALETTE.coconut,
    moonBand: PALETTE.indigo,
    moonShade: SPRING.concrweteShadow,
    colossus: PALETTE.islandBreeze,
    colossusBand: PALETTE.turquoise,
    colossusShade: SPRING.eveningBlue,
  },
  // The land painted beyond the city (scene/hinterland.glsl.ts): farmland (meadow*, the crop* fields, copse hedgerows) to beach to deepening sea,
  // with islands wearing the same grass and sand.
  HINTERLAND: {
    meadowNear: SPRING.lawn,
    meadowFar: SPRING.willowGreen,
    copse: SPRING.freshGreen,
    cropLeaf: SPRING.freshGreen,
    cropStraw: HILLSIDE.straw,
    cropSage: HILLSIDE.sage,
    strand: SPRING.sandstone,
    // The islands in the sea third, darker than the farmland: island over its sand, islandCrown
    // the higher ground inland.
    island: SPRING.mossLush,
    islandCrown: PALETTE.darkGreen,
    // The sea is slate, not turquoise (scene/ocean.glsl.ts): dark water under low gold light.
    shallows: METROPOLITAN.mistBlue,
    sea: METROPOLITAN.duskBlue,
    abyss: METROPOLITAN.harbourTeal,
    glint: SUNSET.lightAutumnGold,
    spray: METROPOLITAN.hazeBlue,
  },
  // The O'Neill cylinder's glass end (scene/endcap.glsl.ts): glassDawn low where the lamp at the
  // hub lights it from inside, glassDusk high where it is clear; hub is the white star there.
  ENDCAP: {
    glassDawn: METROPOLITAN.sunsetGold,
    glassDusk: SPRING.sky2,
    hub: SPRING.coconut,
  },
  // The auspicious clouds (xiangyun) drifting in the cylinder's air (scene/AuspiciousClouds.tsx):
  // a white body with a periwinkle rim, violet curl lines, and gilt and ochre washed underneath.
  XIANGYUN: {
    body: EASTERN.rice,
    rim: EASTERN.periwinkle,
    curl: EASTERN.ultramarine,
    vein: EASTERN.lavender,
    gilt: EASTERN.gilt,
    ochre: EASTERN.ochre,
  },
  // The long wisps streaming between them (scene/streamerCanvas.ts): each body a gradient along
  // its length, tail to head. thin: violet giving way to orange; broad: orange, violet only at
  // the tail. rim outlines both, comb is the brush lines drawn along them.
  STREAMERS: {
    thin: [EASTERN.violet, EASTERN.periwinkle, EASTERN.apricot, EASTERN.tangerine],
    broad: [EASTERN.periwinkle, EASTERN.apricot, EASTERN.tangerine, EASTERN.apricot],
    rim: EASTERN.rice,
    comb: EASTERN.rice,
  },
}
