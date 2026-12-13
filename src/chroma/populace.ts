// The crowd: complexions, hair, clothes, faces, and the guards among them.
// Shared colours by name from palette.ts, the rest as #rrggbb; gathered into CHROMA by gamut.ts.
// Clothes and headwear are the garden's Ancient Greek palette (G); skin and hair stay natural.
import { ANCIENT_GREEK as G } from './palette.ts'
export const POPULACE = {
  crowdDemographics: {
    // Complexion, hair and everyday clothes of the crowd, by origin; read by
    // src/street/crowdDemographics.ts. A seeded RNG picks from each list, so keep their order and
    // length.
    chinese: {
      skin: ['#f0c8a0', '#e8b98f', '#f3d2ad'],
      hairColor: ['#1c1a1a', '#262120', '#3a2c26'],
      top: [
        G.herbalist,
        G.sageGreenGrey,
        G.favouriteAle,
        G.honeyHaven,
        G.westCoast,
        G.vanillaBeanBrown,
      ],
    },
    russian: {
      skin: ['#f6d7c0', '#f2cdb4', '#f8dfcc'],
      hairColor: ['#d9b46a', '#8a5a3a', '#b5562f', '#c9a25a', '#5a4030'],
      top: [
        G.sageGreenGrey,
        G.herbalist,
        G.westCoast,
        G.favouriteAle,
        G.vanillaBeanBrown,
        G.honeyHaven,
      ],
    },
    indian: {
      skin: ['#b9794f', '#a0643e', '#c68b5e'],
      hairColor: ['#17120f', '#221a16', '#2b1d14'],
      top: [
        G.honeyHaven,
        G.favouriteAle,
        G.sageGreenGrey,
        G.herbalist,
        G.vanillaBeanBrown,
        G.westCoast,
      ],
    },
    african: {
      skin: ['#6b4530', '#573624', '#7d5238'],
      hairColor: ['#141110', '#1d1614', '#2a1c14'],
      top: [
        G.favouriteAle,
        G.honeyHaven,
        G.herbalist,
        G.sageGreenGrey,
        G.westCoast,
        G.vanillaBeanBrown,
      ],
    },
    arab: {
      skin: ['#d9a877', '#c99668', '#e2b88a'],
      hairColor: ['#17120f', '#241a14', '#33241a'],
      top: [
        G.herbalist,
        G.westCoast,
        G.favouriteAle,
        G.honeyHaven,
        G.sageGreenGrey,
        G.vanillaBeanBrown,
      ],
    },
    // trousers and skirts, shared by every origin
    bottoms: [G.vanillaBeanBrown, G.westCoast, G.sageGreenGrey, G.favouriteAle, G.herbalist],
  },
  crowd: {
    // Headwear worn by set members of the pedestrian crowd; read by src/street/crowd.ts.
    kippahNavy: G.vanillaBeanBrown,
    kippahCharcoal: G.westCoast,
    turbanSaffron: G.honeyHaven,
    turbanBlue: G.sageGreenGrey,
    hijabTeal: G.herbalist,
    hijabLilac: G.favouriteAle,
    // the white keffiyeh; both wearers share it
    keffiyeh: '#f4f2ec',
  },
  executives: {
    // The zipline-commuting executives' office clothes; read by src/street/executives.ts. Trousers
    // and ties are taken in turn by index.
    shirt: G.herbalist,
    trousers: [G.vanillaBeanBrown, G.westCoast, G.sageGreenGrey],
    ties: [G.favouriteAle, G.honeyHaven, G.westCoast, G.sageGreenGrey, G.herbalist],
  },
  expression: {
    // Faces drawn on every cutout: brows, lids, mouth (scene/Expression.tsx). ink is the outline
    // and feature ink most figures, bubbles and the loader borrow.
    ink: '#15161a',
    // Also the colour brows are darkened halfway toward, so blond brows still read.
  },
  eyes: {
    // The cutouts' eyeballs (scene/Eyes.tsx).
    white: '#ffffff',
  },
  headwear: {
    // Hats, keffiyeh and caps on crowd figures (scene/Headwear.tsx).
    agal: G.vanillaBeanBrown,
    // The doubled black cord holding a keffiyeh.
    black: G.vanillaBeanBrown,
    // The uniform cap's band and peak.
    gold: G.honeyHaven,
    // The uniform cap's badge.
  },
  guards: {
    // The guards' cigarette and its smoke (scene/Guards.tsx).
    smoke: '#d9dcdf',
    paper: '#f4f1e8',
    ember: '#ff6a1a',
  },
}
