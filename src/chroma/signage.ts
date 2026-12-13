// Signs, placards, loudspeakers and screens.
// Shared colours by name from palette.ts, the rest as #rrggbb; gathered into CHROMA by gamut.ts.
import { HILLSIDE, PALETTE, SPRING } from './palette.ts'

export const SIGNAGE = {
  signs: {
    // Shop sign boards (one colour per generic trade) and the entrance name plate. Read by
    // src/scene/signs.ts.
    // Each trade's board and its lettering, both from the shared PALETTE (palette.ts): cream
    // lettering on the dark boards, brown on the light ones, so every sign stays legible.
    trade: {
      phoneRepair: { board: PALETTE.yellow, ink: PALETTE.brown },
      components: { board: PALETTE.darkTurquoise, ink: PALETTE.coconut },
      digitalAccessories: { board: PALETTE.red, ink: PALETTE.coconut },
      drones: { board: PALETTE.brown, ink: PALETTE.coconut },
      computerMall: { board: PALETTE.lakeTurquoise, ink: PALETTE.brown },
      ledDisplays: { board: PALETTE.indigo, ink: PALETTE.brown },
      securityCameras: { board: PALETTE.green, ink: PALETTE.coconut },
      smartWatches: { board: PALETTE.flamingo, ink: PALETTE.brown },
      audio: { board: PALETTE.navyBlue, ink: PALETTE.coconut },
      chipsWholesale: { board: PALETTE.lushGreen, ink: PALETTE.brown },
      powerBanks: { board: PALETTE.darkGreen, ink: PALETTE.coconut },
      devBoards: { board: PALETTE.floraPurple, ink: PALETTE.brown },
    },
    // Lettering on a trade sign that names no ink of its own.
    ink: '#ffffff',
    nameplateBoard: '#1f2a30',
    nameplateFrame: '#c9a227',
    nameplateGilt: '#e9c46a',
  },
  placard: {
    // Shack door signs, taped paper notices and crate labels drawn on canvases. Read by
    // src/scene/placard.ts.
    // Base of the rust blooms; code adds up to +40 red and +20 green per bloom and sets the alpha.
    rust: '#6e3c14',
    // Streaks fading downwards; alpha stays in code.
    grime: '#281e14',
    // Lettering on a yard sign that names no ink of its own.
    signInk: '#ffffff',
    signEdge: '#000000',
    paper: '#f3ecd8',
    tape: '#dcd2a0',
    noticeRed: '#d0201a',
    noticeEnglish: '#333333',
    labelCard: '#fffdf5',
    labelInk: '#212529',
  },
  psaLoudspeaker: {
    // The civic post on the lake shore: board, pole and horn speakers (scene/PsaLoudspeaker.tsx).
    steel: SPRING.parkingLotGray,
    horn: SPRING.sandstone,
    frame: HILLSIDE.umber,
    faceTint: '#ffffff',
    // Material colour under the poster (public/textures/psaCoreValues.jpg); white shows it as it is.
  },
  invitation: {
    // The zipline invitation board: a cutout executive on a trolley and a speech bubble. Read by
    // src/scene/invitation.ts.
    shirt: '#f6f5f0',
    skin: '#f0c8a0',
    shoes: '#2b3247',
    hair: '#1c1a1a',
    eyeWhite: '#ffffff',
    bubble: '#ffffff',
    keycap: '#ffffff',
  },
  audioFilers: {
    // Store loudspeaker cabinets (scene/AudioFilers.tsx).
    cabinet: '#1c1c20',
    woofer: '#5b5f66',
    tweeter: '#9aa0a8',
  },
  echogram: {
    // The overhead echo map: sound paths and the walker's pin (Echogram.tsx).
    path: '#ffffff',
    // Dashed sound paths; their alpha, set by loudness, stays in code.
    pin: '#ffffff',
  },
  doomscrollingIlluminance: {
    // Phone light washing a face. Read by src/scene/DoomscrollingIlluminance.tsx.
    // Each cut to a new clip floods the screen with the next of these, at random.
    hues: ['#29e0ff', '#ff3d9a', '#ffb21f', '#7dff5a', '#9b6bff', '#fff4dc', '#ff4b3a'],
    // The white-hot frame each cut opens on.
    flash: '#ffffff',
  },
}
