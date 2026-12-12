// The crowd: complexions, hair, clothes, faces, and the guards among them.
// Shared colours by name from palette.ts, the rest as #rrggbb; gathered into CHROMA by gamut.ts.
export const POPULACE = {
  crowdDemographics: {
    // Complexion, hair and everyday clothes of the crowd, by origin; read by
    // src/street/crowdDemographics.ts. A seeded RNG picks from each list, so keep their order and
    // length.
    chinese: {
      skin: ['#f0c8a0', '#e8b98f', '#f3d2ad'],
      hairColor: ['#1c1a1a', '#262120', '#3a2c26'],
      top: ['#f2f2ee', '#2f4b7c', '#d94f4f', '#f0c040', '#5a8f6a', '#30323a'],
    },
    russian: {
      skin: ['#f6d7c0', '#f2cdb4', '#f8dfcc'],
      hairColor: ['#d9b46a', '#8a5a3a', '#b5562f', '#c9a25a', '#5a4030'],
      top: ['#7a98b8', '#f2f2ee', '#3f5d4a', '#b04a5a', '#444a5c', '#e0d2b0'],
    },
    indian: {
      skin: ['#b9794f', '#a0643e', '#c68b5e'],
      hairColor: ['#17120f', '#221a16', '#2b1d14'],
      top: ['#e8902c', '#1f8a8a', '#c2337a', '#f2f2ee', '#3d5fa8', '#e6c23a'],
    },
    african: {
      skin: ['#6b4530', '#573624', '#7d5238'],
      hairColor: ['#141110', '#1d1614', '#2a1c14'],
      top: ['#e4572e', '#f2c14e', '#2e86ab', '#f2f2ee', '#3c8d5a', '#7b4fa3'],
    },
    arab: {
      skin: ['#d9a877', '#c99668', '#e2b88a'],
      hairColor: ['#17120f', '#241a14', '#33241a'],
      top: ['#f2f2ee', '#3a5a78', '#8a3b3b', '#c8b48a', '#2f4f44', '#30323a'],
    },
    // trousers and skirts, shared by every origin
    bottoms: ['#2a2d36', '#3b4a6b', '#5b5148', '#1f2a24', '#6b6f76'],
  },
  crowd: {
    // Headwear worn by set members of the pedestrian crowd; read by src/street/crowd.ts.
    kippahNavy: '#1d2b4f',
    kippahCharcoal: '#26262b',
    turbanSaffron: '#d9822b',
    turbanBlue: '#2b4a8a',
    hijabTeal: '#2f6f73',
    hijabLilac: '#b9a0c9',
    // the white keffiyeh; both wearers share it
    keffiyeh: '#f4f2ec',
  },
  executives: {
    // The zipline-commuting executives' office clothes; read by src/street/executives.ts. Trousers
    // and ties are taken in turn by index.
    shirt: '#f6f5f0',
    trousers: ['#23262e', '#2b3247', '#3a3d44'],
    ties: ['#b5523f', '#2f4b7c', '#30323a', '#5a8f6a', '#7b4fa3'],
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
    agal: '#17171a',
    // The doubled black cord holding a keffiyeh.
    black: '#121317',
    // The uniform cap's band and peak.
    gold: '#d4af37',
    // The uniform cap's badge.
  },
  guards: {
    // The guards' cigarette and its smoke (scene/Guards.tsx).
    smoke: '#d9dcdf',
    paper: '#f4f1e8',
    ember: '#ff6a1a',
  },
}
