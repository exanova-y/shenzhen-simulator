// What moves people: e-scooters, boats, mopeds.
// Shared colours by name from palette.ts, the rest as #rrggbb; gathered into CHROMA by gamut.ts.
import { HILLSIDE, PIGMENT, SPRING } from './palette.ts'

export const CONVEYANCES = {
  escooters: {
    // The electric-scooter fleet and its riders; read by src/street/escooters.ts. Riders take these
    // in turn by index, so keep order and length.
    // deck and stem paint
    decks: ['#2c2f36', '#e4e1d8', '#3f6f8f', '#c2412d', '#2c2f36'],
    helmets: ['#f2c230', '#f2f0ea', '#2b4a8a', '#d9532c', '#4f8f5a'],
    jackets: ['#f2c230', '#2b6fb3', '#3a3d44', '#c2412d', '#e8e4da'],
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
    ink: '#15161a',
    steel: '#9a9ca3',
    lamp: '#fff1b8',
    tail: '#d8322a',
    quilt: '#2a3348',
    crate: '#e9e6de',
  },
  sampan: {
    // The sampan. Read by src/scene/Sampan.tsx.
    thwart: '#c9a273',
  },
  vendorSampan: {
    // The hardware hawkers' boat. Read by src/scene/VendorSampan.tsx and flotillaCanvases.ts.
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
