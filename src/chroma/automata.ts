// The machinic garden's colours: the soft octopus robots and the machine plants in the planters.
// Taken from src/octopus-garden.html, the concept render they are drawn from.
import { METROPOLITAN, PIGMENT, SPRING } from './palette.ts'

export const AUTOMATA = {
  octobot: {
    // White TPU skin, printed in one piece. Read by src/scene/octobotAnatomy.tsx.
    skin: '#f6f4ef',
    // The two camera eyes, the engraved smile and the range-sensor windows: gloss black.
    lens: '#0c0d10',
    glint: '#ffffff',
  },
  machinicFlora: {
    // Read by src/scene/MachinicFlora.tsx.
    stem: '#3b4144', // dark machined steel
    copper: '#b86f45',
    brass: '#c9a258',
    // Photovoltaic fronds, tinted per leaf between these two.
    frond: '#1f4a4a',
    frondPale: '#2e5f52',
    bulb: '#fff6e8', // the glass bulb flowers, warm white
    // Multiplies the rust scan (Rust009) on stems, arches and gears; white leaves it as scanned.
    rust: '#ffffff',
  },
  dataCentre: {
    // The server halls the cranes lay on the roofs (src/scene/DataCentres.tsx): white shells, dark
    // intake louvres and fans, and a lit strip of rack status lights that the ink pass's glow blooms.
    shell: SPRING.coconut,
    vent: SPRING.steelBlue,
    status: METROPOLITAN.confidentBlue,
  },
  kite: {
    // The crane kites' streamer tail (src/scene/KiteRig.tsx), black as the crane's flight feathers.
    tail: PIGMENT.ink,
  },
  freight: {
    // What else the crane kites carry (src/scene/FreightCuriosities.tsx).
    wafer: '#8d90a6', // polished silicon, grey with a violet cast
    waferDie: '#c3b4e0', // the grid of dies, catching the light
    gold: SPRING.dirtGold, // a dilution refrigerator's gilded plates
    coax: '#b86f45', // its copper lines
    dish: SPRING.coconut,
    feed: METROPOLITAN.smokeGrey, // the dish's feed arm and horn
    crtCase: PIGMENT.sand, // a beige 1990s monitor
    crtScreen: '#3f8f5a', // green phosphor, lit
  },
}
