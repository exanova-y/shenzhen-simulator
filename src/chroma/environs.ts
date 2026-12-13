import { HILLSIDE, METROPOLITAN, PALETTE, PIGMENT, SPRING, SUNSET } from './palette.ts'
// Sky, buildings, plants, ground and water: the world the figures stand in.
// Shared colours by name from palette.ts, the rest as #rrggbb; gathered into CHROMA by gamut.ts.
export const ENVIRONS = {
  // The v2 sky (rendering/firmament.ts): [colour, up where it has fully taken over], horizon first.
  // up runs 0 at the horizon to 1 overhead: 0.2 is about 3°, 0.33 about 8°, 0.55 about 25°, 0.95
  // about 85°. Add a stop anywhere, keeping the numbers increasing.
  SKY_GRADIENT: [
    [METROPOLITAN.sunsetGold, 0.2],
    [SPRING.coconut, 0.33],
    [PALETTE.islandBreeze, 0.55],
    [METROPOLITAN.confidentBlue, 0.95],
  ],
  SKY: {
    // The daytime sky dome (scene/weather-2.ts, celestial.glsl.ts space()): a blue gradient, the
    // printed sun and the clouds; overcast also greys the v2 sky. Cerulean zenith rather than
    // Klein blue: Klein leans violet, which reads as red in the sky. Greys and cloud whites lean
    // blue, not warm, so the whole dome stays cool.
    zenith: '#0058d6',
    horizon: '#8fcdf7',
    overcast: '#c0c8d2',
    sun: '#fff6d8',
    cloudLit: '#f6f9fd',
    cloudShade: '#bfc8d6',
  },
  // Wall, band, roof per scheme (scene/Buildings.tsx), picked by id; a PIGMENT.glass wall is
  // curtain wall.
  BUILDINGS: [
    {
      wall: SUNSET.lightAutumnGold,
      band: SUNSET.darkViolet,
      roof: SUNSET.veryDarkAvocado,
    },
    {
      wall: SUNSET.lightAutumnGold,
      band: SUNSET.veryDarkAvocado,
      roof: SUNSET.goldenOlive,
    },
    {
      wall: PIGMENT.glass,
      band: SUNSET.darkViolet,
      roof: SUNSET.veryDarkAvocado,
    },
    {
      wall: SUNSET.lightOrangeSpice,
      band: SUNSET.goldenOlive,
      roof: SUNSET.darkViolet,
    },
    {
      wall: SUNSET.lightAutumnGold,
      band: SUNSET.lightShellPink,
      roof: SUNSET.goldenOlive,
    },
  ],
  // The ink look's buildings, read as glass pavilions in a space habitat: the wall is the tint of
  // a transparent pane (rendering/vitreous.ts), sea-glass blues with one lilac and one blossom
  // pink; the floor bands are its pale or soft-gold frame and the roofs pale or deep blue, both
  // opaque so the massing still reads through the glass.
  // Same count as BUILDINGS, so each id keeps its place in the rotation.
  BUILDINGS_INK: [
    { wall: PALETTE.islandBreeze, band: PALETTE.coconut, roof: SPRING.eveningBlue },
    { wall: PALETTE.lakeTurquoise, band: SPRING.sandstone, roof: SPRING.coconut },
    { wall: PALETTE.indigo, band: HILLSIDE.harvestGold, roof: SPRING.skyBlue },
    { wall: SPRING.cherryBlossom, band: SPRING.coconut, roof: PALETTE.navyBlue },
    { wall: SPRING.lakeBlue, band: METROPOLITAN.sunsetGold, roof: PALETTE.coconut },
  ],
  // The flooded street's walkways (rendering/ink-v2/Boardwalks.tsx): split-bamboo culms laid across the
  // deck (their nodes and gaps drawn in rendering/ink-v2/culms.ts), on stilts of whole culms.
  boardwalk: {
    culm: HILLSIDE.straw,
    stilt: HILLSIDE.harvestGold,
  },
  PLANTS: {
    // Per species (shapes and models: scene/flora.ts). crown: the simple shape seen far off. leaf:
    // the close-up model's green leaves take this hue at their own lightness. bloom: replaces
    // the model's flower colour. accent: the blossom or fruit dots over the crown.
    banyan: {
      crown: SPRING.mossLush,
      leaf: SPRING.mossFresh,
    },
    camphor: {
      crown: PALETTE.green,
      leaf: SPRING.freshGreen,
    },
    orchid: {
      crown: SPRING.lawn,
      leaf: SPRING.lawn,
      accent: SPRING.cherryBlossom,
    },
    orange: {
      crown: SPRING.mossLush,
      leaf: PALETTE.green,
      accent: HILLSIDE.rust,
    },
    palm: {
      crown: SPRING.mossShade,
      leaf: SPRING.lushGreen,
    },
    bougainvillea: {
      crown: SPRING.burgundy,
      leaf: PALETTE.green,
      bloom: SPRING.burgundy,
    },
    pyrrosia: {
      crown: SPRING.lawn,
      leaf: SPRING.lawn,
    },
    rhaphiolepis: {
      crown: SPRING.mossShade,
      leaf: SPRING.mossLush,
    },
    ixora: {
      crown: SPRING.mossLush,
      leaf: PALETTE.green,
    },
    ixoraYellow: {
      crown: SPRING.mossLush,
      leaf: PALETTE.green,
    },
    ixoraPurple: {
      crown: SPRING.mossLush,
      leaf: PALETTE.green,
    },
    // Built in code (scene/mangroveGeometry.ts): glossy dark leaves over grey-brown stilt roots.
    mangrove: {
      crown: SPRING.mossShade,
      leaf: SPRING.mossLush,
      bark: HILLSIDE.umber,
    },
  },
  GROUNDCOVER: {
    // Beds and far-off trunks, as the ink look washes them; v2 shows its scans untinted. hedge:
    // clipped hedge beds. soil: the bare strips down the bougainvillea beds.
    hedge: SPRING.mossLush,
    shrubBed: SUNSET.veryDarkAvocado,
    soil: SPRING.mossFresh,
    trunk: SUNSET.veryDarkAvocado,
    // The light plants give off in the ink look's glow (scene/ink.glsl.ts): a pale spring green.
    aura: SPRING.willowGreen,
  },
  DAYLIGHT: {
    // The v2 haze (rendering/Daylight.tsx): Pearl River Delta air is humid and hazy most of the
    // year, a warm-grey horizon. How thick it is lives in rendering.json (sky.haze).
    haze: '#b9c1c4',
  },
  water: {
    // Canal water in v2 (rendering/photoreal/water.ts): a blue under its reflections, as see-through
    // as rendering.json water.opacity. Was METROPOLITAN.asphaltBlack.
    body: METROPOLITAN.hazeBlue,
  },
  glazing: {
    // Shop windows (rendering/glazing.ts). pane: the glass's own colour, dark so it does not read
    // as paint. shoplight: fluorescent-lit interiors, a cool white (was linear 0.81, 0.84, 0.82).
    pane: '#0d1214',
    shoplight: '#e8ecea',
  },
  reflection: {
    // The small studio sky polished surfaces reflect. Read by src/scene/reflection.ts.
    zenith: '#39445a',
    aboveHorizon: '#15181f',
    belowHorizon: '#0a0a0d',
    nadir: '#050506',
    // The two tall light panels on the horizon; their alpha ramps stay in code.
    panel: '#ffffff',
    sun: '#ffffff',
  },
  waterScene: {
    // The canal and lake as scene meshes (the group water belongs to rendering/water.ts). Read by
    // src/scene/Water.tsx.
    surface: PALETTE.darkTurquoise, // the ink canal's body (rendering/ink/canal.ts)
    coping: '#cfc6b0',
    footbridge: '#d8cdb4',
    // The footbridges in the ink look are glass, deck and parapets, wearing the inked glass tile:
    // a pale sea-glass deck so the canal shows under foot, clearer turquoise sides.
    footbridgeGlass: SPRING.sky2,
    parapetGlass: PALETTE.turquoise,
  },
  pavement: {
    // Paving stones. Read by src/scene/Pavement.tsx.
    // Mean colour of the pale stones (the ink look); each strays a little in lightness.
    pale: '#c3c2bd',
    dark: '#76787b',
    // Multiplies the concrete scan; white leaves it as scanned.
    concrete: '#ffffff',
  },
  greenery: {
    // Planting beds. Read by src/scene/Greenery.tsx. White keys multiply a scan or texture; white
    // leaves it as given.
    soilScan: '#ffffff',
    marbleScan: '#ffffff',
    lawn: '#ffffff',
  },
  meadow: {
    // Meadow grass. Read by src/scene/Meadow.tsx.
    // Green blade tint at the luminance of the original scan.
    crown: SPRING.freshGreen,
  },
}
