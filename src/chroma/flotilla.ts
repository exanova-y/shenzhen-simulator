// The hardware hawkers on the vendor sampan, and what they sell.
// Shared colours by name from palette.ts, the rest as #rrggbb; gathered into CHROMA by gamut.ts.
import { HILLSIDE, METROPOLITAN, PALETTE, PIGMENT, SPRING, SUNSET } from './palette.ts'

export const FLOTILLA = {
  vendors: {
    // The seven invented hawkers (src/street/vendors.ts names each one's paints by these keys).
    // Read by src/rendering/ink-v2/vendorFigures.tsx.
    skins: {
      porcelain: '#f3d3b5',
      honey: '#e2b07f',
      almond: '#c98e5e',
      umber: '#9a6342',
      ebony: '#5e3a26',
    },
    tresses: {
      jet: '#1b1714',
      chestnut: HILLSIDE.umber,
      silver: '#cfcfcc',
      henna: HILLSIDE.terracotta,
      ash: METROPOLITAN.smokeGrey,
    },
    cloths: {
      vermilion: PIGMENT.vermilion,
      jade: PIGMENT.jade,
      violet: SUNSET.darkViolet,
      ochre: PIGMENT.ochre,
      dusk: METROPOLITAN.duskBlue,
      coconut: PALETTE.coconut,
      teal: PALETTE.darkTurquoise,
      denim: PALETTE.navyBlue,
      charcoal: METROPOLITAN.charcoal,
      marigold: HILLSIDE.marigold,
      rust: HILLSIDE.rust,
    },
    ink: '#15161a', // expression.ink
    eyeWhite: '#ffffff', // eyes.white
  },
  quadcopter: {
    // The drones, parked, held up and hovering. Read by src/scene/quadcopter.tsx.
    shell: PALETTE.coconut,
    arm: METROPOLITAN.charcoal,
    rotor: METROPOLITAN.asphaltBlack,
    lens: '#15161a',
    // Navigation lights: port red, starboard green.
    port: PALETTE.red,
    starboard: '#7dff3a',
    // The parcel a delivery drone carries over the street (src/scene/Couriers.tsx): artifacts' kraft.
    parcel: '#c9a46c',
  },
  benchOscilloscope: {
    // The bench oscilloscopes. Read by src/rendering/ink-v2/benchOscilloscope.tsx and flotillaCanvases.ts.
    case: METROPOLITAN.limestone,
    bezel: METROPOLITAN.asphaltBlack,
    knob: METROPOLITAN.smokeGrey,
    // The tube's face, its graticule and the phosphor trace drawn on it.
    tube: '#06140a',
    graticule: '#1f5a2a',
    phosphor: '#7dff3a',
    // Multiplies the screen texture; white leaves it as drawn.
    screen: '#ffffff',
  },
  lithostepper: {
    // The miniature lithography steppers. Read by src/rendering/ink-v2/lithostepper.tsx.
    shell: PALETTE.coconut,
    housing: METROPOLITAN.limestone,
    trim: METROPOLITAN.confidentBlue,
    lens: METROPOLITAN.charcoal,
    lensRing: '#b9bcc4', // jensenJacket.metal
    // Bare silicon under the lamp has a violet sheen.
    wafer: SPRING.indigoPurple,
    // The signal tower, top to bottom.
    beaconRed: PALETTE.red,
    beaconAmber: '#ffb020', // boats.ledAmber
    beaconGreen: '#7dff3a', // boats.ledGreen
  },
  sundries: {
    // Wire spools and bare circuit boards. Read by src/rendering/ink-v2/VendorWares.tsx.
    flange: METROPOLITAN.asphaltBlack,
    copper: HILLSIDE.rust,
    enamel: PALETTE.red,
    // Multiplies the circuit-board texture; white leaves it as drawn.
    boardFace: '#ffffff',
  },
}
