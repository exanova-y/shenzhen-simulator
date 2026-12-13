// The flooded street's giant water plants (rendering/ink-v2/AquaticFlora.tsx): Victoria pads, lotus, reeds.
// Shared colours by name from palette.ts, the rest as #rrggbb; gathered into CHROMA by gamut.ts.
import { HILLSIDE, PALETTE, SPRING, SUNSET } from './palette.ts'

export const HYDROPHYTES = {
  aquaticFlora: {
    // Multiplies the drawn venation (rendering/ink-v2/padVenation.ts); white leaves it as drawn, so each
    // pad or leaf takes its colour from the tints below.
    wash: '#ffffff',
    // Victoria pads, one tint apiece, and the upturned lip, red-violet as on the real plant.
    pads: [SPRING.freshGreen, PALETTE.green, SPRING.lawn],
    rim: SUNSET.lightShellPink,
    // Lotus leaves are glaucous, a bluer green than the pads.
    leaves: [HILLSIDE.sage, SPRING.lawn, HILLSIDE.lichen],
    stalk: SPRING.mossFresh,
    // Flowers by bloom: a Victoria opens white and turns pink on its second night.
    victoria: { white: PALETTE.coconut, pink: SPRING.cherryBlossom },
    lotus: { white: SPRING.cherryBlossom, pink: SPRING.burgundy },
    // Seed pods: green while ripening, umber once dried.
    pod: [SPRING.freshGreen, HILLSIDE.umber],
    reeds: [HILLSIDE.oliveDrab, SPRING.freshGreen, SPRING.mossLush],
  },
  // Round floating gardens (rendering/ink-v2/FloatingGardens.tsx): a raft of lashed culms under a soil bed.
  floatingGarden: { raft: HILLSIDE.harvestGold, soil: SPRING.soilBrown },
  // The giant lotus to sit in (rendering/ink-v2/GiantLotus.tsx): petals flushed pink at the tips, a
  // seed-pod seat, and a pad wider than the flower.
  giantLotus: {
    petals: [SPRING.cherryBlossom, PALETTE.flamingo, SPRING.burgundy],
    pod: SPRING.willowGreen,
    pad: SPRING.mossLush,
  },
}
