/**
 * The shared palettes, as raw #rrggbb so the editor shows a swatch beside each. Every other colour
 * file (environs, populace, protagonists, conveyances, artifacts, signage) borrows from these by
 * name, so an edit here carries to everything painted with it. gamut.ts gathers them all as CHROMA.
 */

export const PALETTE = {
  brown: '#532324',
  red: '#aa3429',
  flamingo: '#fb9f8b',
  yellow: '#f49519',
  green: '#6f761f',
  darkGreen: '#2e3d19',
  turquoise: '#9dc6ca',
  lakeTurquoise: '#6bb6bc',
  darkTurquoise: '#077b88',
  islandBreeze: '#a2dcf1',
  navyBlue: '#769abf',
  indigo: '#B7BCD8',
  pale: '#e2ccc6',
  lushGreen: '#a5bb1a',
  floraPurple: '#f5cae8',
  coconut: '#ece9df',
}

export const SPRING = {
  burgundy: '#C48FAD',
  cherryBlossom: '#EAC7D0',
  skyBlue: '#C7D6E8',
  lakeBlue: '#93BAD9',
  indigoPurple: '#898FE2',
  sky0: '#7D9FB4',
  sky1: '#80B4CC',
  sky2: '#D2E9E1',
  Violet: '#4D489D',
  lawn: '#9CB27D',
  willowGreen: '#D0CA87',
  freshGreen: '#90A748',
  mossFresh: '#6a672a',
  mossLush: '#48560e',
  mossShade: '#484b36',
  lushGreen: '#21370B',
  barkBrown: '#301802',
  soilBrown: '#834A1F',
  designBrown: '#a97444',
  soyCocoa: '#937452',
  felt: '#8C8262',
  sandstone: '#f7eac2',
  coconut: '#FFF9F1',
  parkingLotGray: '#C0C5CF',
  concretePurple: '#978ABE',
  concrweteShadow: '#676391',
  eveningBlue: '#47589D',
  steelBlue: '#0A0B2F',
  dirtGold: '#cca94a',
}

export const METROPOLITAN = {
  // A city at golden hour (colorpalette.org): the buildings' paints, walls and trim alike.
  confidentBlue: '#2c94c7',
  hazeBlue: '#94becf',
  taupe: '#908c87',
  limestone: '#e0d9c3',
  smokeGrey: '#65615e',
  asphaltBlack: '#161b19',
  slateTeal: '#67848b',
  sunsetGold: '#fdd660',
  mistBlue: '#88a9bf',
  duskBlue: '#556b7f',
  harbourTeal: '#4a6067',
  charcoal: '#4a4645',
}

export const SUNSET = {
  // A field at sunset (StitchPalettes, DMC threads): darkViolet DMC 327, lightShellPink 223,
  // lightOrangeSpice 722, lightAutumnGold 3855, goldenOlive 832, veryDarkAvocado 936.
  darkViolet: '#5b3b62',
  lightShellPink: '#a15d5f',
  lightOrangeSpice: '#e79353',
  lightAutumnGold: '#f6ca84',
  goldenOlive: '#997215',
  veryDarkAvocado: '#414118',
}

export const HILLSIDE = {
  // A lone tree on a hill at sunset (colorpalette.org): SUNSET's companion, the leaves' greens.
  skyTeal: '#73a1aa',
  sage: '#a3af97',
  umber: '#5e4114',
  rust: '#c5662d',
  straw: '#ccb678',
  marigold: '#eba437',
  oliveDrab: '#6c5819',
  peat: '#302707',
  harvestGold: '#deb55b',
  lichen: '#8ca4a2',
  mossOlive: '#44440a',
  terracotta: '#af4b2c',
}

export const PIGMENT = {
  // Sampled from stylereference.jpeg: muted mineral pigments on warm paper; the ink look's
  // paints. grout is the bedding between paving stones.
  paper: '#efe3c4',
  sand: '#e6d2a2',
  grout: '#9a9b98',
  footway: '#dcc994',
  road: '#9b9c9a',
  slate: '#7f858c',
  jade: '#7fa890',
  wood: '#9a6f4a',
  ochre: '#d9b55e',
  vermilion: '#b5523f',
  glass: '#8fb1bd',
  granite: '#5d5f63',
  ink: '#14110f',
}

export const ANCIENT_GREEK = {
  // The garden's palette (nova/garden/data/palette.json, "Ancient Greek"): sage to near-black
  // brown. What the figures wear (populace.ts, protagonists.ts).
  herbalist: '#979e88',
  honeyHaven: '#b99260',
  favouriteAle: '#9c723f',
  sageGreenGrey: '#687965',
  westCoast: '#5a4a31',
  vanillaBeanBrown: '#342e18',
}

export const EASTERN = {
  // Sampled from INLEE's "東方 Eastern Aesthetics" (2024): auspicious clouds in white on
  // periwinkle, gilded underneath, their curls drawn in violet lines.
  periwinkle: '#9a9ae6',
  lavender: '#bdb9f0',
  ultramarine: '#5f5fd4',
  gilt: '#dcb48a',
  ochre: '#c48f5c',
  rice: '#fcf9f4',
  // The streamers' warm end: oranger than gilt, as the wisps glow where the sun catches them.
  apricot: '#f2a965',
  tangerine: '#e5803f',
  violet: '#7a5fd0',
}

export const LUT = {
  // What chroma/lut.ts pulls the v2 frame toward: the groups named in painted (not the sky),
  // shadows toward shadow, highlights toward highlight. ["SPRING","METROPOLITAN"] was spring.
  painted: ['SUNSET', 'HILLSIDE', 'SPRING'],
  // was #3b2557
  shadow: SUNSET.darkViolet,
  // was #fff3df
  highlight: SUNSET.lightAutumnGold,
}

/** The paints the LUT (lut.ts) pulls toward: the palettes LUT.painted names, merged. */
const NAMED: Record<string, object> = { PALETTE, SPRING, METROPOLITAN, SUNSET, HILLSIDE, PIGMENT }
export const PAINTED: Record<string, string> = Object.assign(
  {},
  ...LUT.painted.map((name) => NAMED[name]),
)
export const SHADOW = LUT.shadow
export const HIGHLIGHT = LUT.highlight
