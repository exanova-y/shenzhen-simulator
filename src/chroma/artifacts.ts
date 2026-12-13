import { EASTERN, SPRING } from './palette.ts'
// Props, salvage, shop stock and fittings.
// Shared colours by name from palette.ts, the rest as #rrggbb; gathered into CHROMA by gamut.ts.
export const ARTIFACTS = {
  pulse: {
    ink: '#231f27',
    shadow: '#343442',
    steel: '#505866',
    slate: '#737f92',
    silver: '#a9b5c7',
    cuff: '#414b54',
    umber: '#975e4a',
    skin: '#e9bca1',
    light: '#ffe2c6',
    edge: SPRING.Violet,
    blue: EASTERN.violet,
    ice: EASTERN.lavender,
    mist: SPRING.coconut,
    core: EASTERN.rice,
    halo: EASTERN.periwinkle,
    violet: EASTERN.violet,
    pearl: EASTERN.rice,
  },
  salvage: {
    // Canvas faces of the rooftop salvage shacks: tin, scrap circuit boards, a dead CRT, floor
    // planks. Read by src/scene/salvage.ts.
    corrugated: {
      ribTrough: '#6f7478',
      ribCrest: '#c3c6c4',
      // Streaks running down from the fixings; alpha stays in code.
      rust: '#96502d',
      // The rusted band along the bottom edge; alpha stays in code.
      rustFoot: '#8c5532',
      rivet: '#4a4c4f',
    },
    fr4: {
      laminate: '#2f6a44',
      trace: '#6aa57d',
      chip: '#1b1c1f',
      pin: '#c8a84e',
    },
    blue: {
      laminate: '#2d4f78',
      trace: '#7d9cc0',
      chip: '#16171a',
      shield: '#b8bcc0',
      capacitor: '#e4dccb',
    },
    phenolic: {
      laminate: '#9a6a3c',
      trace: '#d8c08a',
      partPale: '#c9b58a',
      partDark: '#5e3a2a',
      partBlue: '#3b5f8a',
      chip: '#26221f',
    },
    motherboard: {
      laminate: '#3a5a3e',
      // The odd slot out (an AGP slot) is brown; the rest are white PCI.
      firstSlot: '#5a4a34',
      slot: '#e8e2d2',
      slotBore: '#26272a',
      heatsink: '#c9ccd0',
      shield: '#6b6f74',
      ramStick: '#26272a',
      chip: '#1b1c1f',
    },
    crt: {
      bezel: '#2c2f2d',
      // Top, middle and bottom of the dark glass gradient.
      glass: ['#2a302c', '#4b5a52', '#232825'],
      // Drawn at low alpha (in code) over the glass.
      scanLine: '#000000',
      highlight: '#dce8e0',
    },
    planks: {
      // One per 32 px plank, cycling down the tile.
      boards: ['#9a7350', '#8b6545', '#a57c56', '#93694a'],
      grain: '#462d1c',
      seam: '#4a3424',
    },
  },
  scrapyard: {
    // Signboards of the rooftop salvage traders; read by src/street/scrapyard.ts.
    oldChen: '#c92a2a',
    xinyuan: '#1864ab',
    hengda: '#2b8a3e',
    goldenPlatter: '#f1c40f',
    // dark lettering, since white would not read on the yellow board
    goldenPlatterInk: '#212529',
    reborn: '#087f5b',
  },
  hardware: {
    // Canvas faces of the boat's cargo: server rack fronts and a bare circuit board. Read by
    // src/scene/hardware.ts.
    rackChassis: '#0e0f12',
    rackUnit: '#3b3e46',
    vent: '#15161a',
    driveBay: '#23252b',
    // Every fourth unit's status light, offset by two.
    ledAmber: '#ffb020',
    ledGreen: '#7dff3a',
    ledPower: '#76b900',
    laminate: '#1f6b3a',
    trace: '#59b877',
    chip: '#17181c',
    die: '#b9bcc4',
    edgeGold: '#d6b24a',
  },
  posts: {
    // Rooftop security guards and their plastic chairs; read by src/street/posts.ts. A seeded RNG
    // picks from each list, so keep order and length.
    // dark property-management uniform and matching peaked cap
    uniforms: ['#1f2a44', '#22252b', '#2b3550'],
    // moulded chairs: red, blue, white twice (the common garden chair), green
    plastic: ['#c0392b', '#2f6fb0', '#f1efe8', '#f1efe8', '#3f8f5a'],
  },
  shack: {
    // Rooftop salvage shacks. Read by src/scene/Shack.tsx. White keys multiply a canvas texture
    // from salvage.ts or placard.ts; white leaves it as drawn.
    tin: '#ffffff',
    floor: '#ffffff',
    notice: '#ffffff',
    sign: '#ffffff',
    lamp: '#fff1b8',
  },
  stock: {
    // Salvage stock on the shack shelves. Read by src/scene/Stock.tsx. White keys multiply a
    // texture or the per-carton tint; white leaves it as given.
    label: '#ffffff',
    carton: '#ffffff',
    board: '#ffffff',
    screen: '#ffffff',
    monitorCase: '#d8cfb8',
  },
  shopfront: {
    // Shop bays. Read by src/scene/shopfront.ts.
    doorPanel: '#f6ecd2',
  },
  shelving: {
    // Shelf stock. Read by src/scene/shelving.ts.
    // Every other carton layer is plain kraft; the rest take the shop's tint.
    kraft: '#c9a46c',
  },
  sceneGltf: {
    // Loaded glTF scenes. Read by src/scene/sceneGltf.ts.
    // Material colour when the source material carries none.
    untinted: '#ffffff',
  },
  models: {
    // Repainted plant models. Read by src/scene/models.ts.
    // Colour of a textured material, which carries its colour in the map.
    mapped: '#ffffff',
  },
  shops: {
    // Shop bays. Read by src/scene/Shops.tsx.
    // Multiplies each door panel's own tint; white leaves it as given.
    flat: '#ffffff',
  },
  chairs: {
    // Street chairs. Read by src/scene/Chairs.tsx.
    // Multiplies each chair's own tint; white leaves it as given.
    chair: '#ffffff',
  },
  batch: {
    // Instanced batches. Read by src/scene/Batch.tsx.
    // Instance colour of an item with none, in a batch where others are tinted.
    untinted: '#ffffff',
  },
  cutout: {
    // The cardboard-cutout figures. Read by src/scene/Cutout.tsx.
    ink: '#15161a',
  },
}
