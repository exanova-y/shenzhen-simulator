// What moves people: e-scooters, boats, mopeds.
// Shared colours by name from palette.ts, the rest as #rrggbb; gathered into CHROMA by gamut.ts.
import { ANCIENT_GREEK, HILLSIDE, PIGMENT, SPRING, SUNSET } from './palette.ts'

export const CONVEYANCES = {
  escooters: {
    // The electric-scooter fleet and its riders; read by src/street/escooters.ts. Riders take these
    // in turn by index, so keep order and length.
    // Machines and helmets from the palettes the LUT paints with (SUNSET, HILLSIDE, SPRING);
    // jackets from the crowd's Ancient Greek (populace.ts), so riders dress like the pedestrians.
    // The courier yellow is marigold: still a delivery uniform, but the sunset's yellow, not a brand's.
    // deck and stem paint
    decks: [
      SUNSET.darkViolet,
      SPRING.sandstone,
      HILLSIDE.skyTeal,
      HILLSIDE.terracotta,
      SUNSET.veryDarkAvocado,
    ],
    helmets: [
      HILLSIDE.marigold,
      SPRING.coconut,
      SPRING.eveningBlue,
      HILLSIDE.rust,
      // Never green: a green hat (戴绿帽子) says the wearer's wife is unfaithful.
      SUNSET.lightShellPink,
    ],
    jackets: [
      HILLSIDE.marigold,
      ANCIENT_GREEK.sageGreenGrey,
      ANCIENT_GREEK.westCoast,
      ANCIENT_GREEK.favouriteAle,
      ANCIENT_GREEK.herbalist,
    ],
  },
  boats: {
    // The GPU-cluster boat: graphics cards, server cabinets and their lights. Read by
    // src/scene/Boats.tsx.
    cardShroud: '#2b2d31',
    // The green edge strip on each graphics card.
    cardEdge: '#76b900',
    fan: '#111216',
    case: '#1c1d22',
    // Multiplies the rack-front texture; white leaves it as drawn.
    rackFace: '#ffffff',
    // Multiplies the circuit-board texture; white leaves it as drawn.
    boardFace: '#ffffff',
    ledAmber: '#ffb020',
    ledGreen: '#7dff3a',
  },
  moped: {
    // The commuter e-moped. Read by src/scene/Moped.tsx.
    ink: PIGMENT.ink,
    steel: SPRING.parkingLotGray,
    lamp: SUNSET.lightAutumnGold,
    tail: HILLSIDE.terracotta,
    quilt: SPRING.eveningBlue,
    crate: SPRING.coconut,
  },
  sampan: {
    // The sampan. Read by src/scene/Sampan.tsx.
    thwart: '#c9a273',
  },
  vendorSampan: {
    // The hardware hawkers' boat. Read by src/rendering/ink-v2/VendorSampan.tsx and flotillaCanvases.ts.
    hull: PIGMENT.wood,
    gunwale: HILLSIDE.umber,
    rib: SPRING.soilBrown,
    crate: SPRING.felt,
    oar: SPRING.designBrown,
    // The canopy's basket weave: two tones of split bamboo, drawn on a canvas.
    weaveLight: HILLSIDE.straw,
    weaveDark: HILLSIDE.oliveDrab,
    // Multiplies the weave texture; white leaves it as drawn.
    weaveTint: '#ffffff',
  },
}
