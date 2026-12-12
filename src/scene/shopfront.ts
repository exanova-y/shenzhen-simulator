// What is mounted on each shop bay, as boxes to be drawn in batches. No React.
import type { Texture } from 'three'
import type { Bay } from '../street/storefronts.ts'
import type { Placement } from './Batch.tsx'
import { PIGMENT } from '../chroma/palette.ts'
import { CHROMA } from '../chroma/gamut.ts'
import { CANOPY_DEPTH, GLASS_HEIGHT, PIER, SIGN_HEIGHT, box, frame } from './storefront.ts'

// Metres, in the bay's local frame (see storefront.ts).
const DOOR_WIDTH = 3.6
const DOOR_HEIGHT = 3.0
const PLATE_HEIGHT = 1.8 // taller than a shop sign: the building's name outranks its tenants
const PORTICO_DEPTH = CANOPY_DEPTH + 1.2

export interface Fittings {
  /** shop windows and the glazed sides of entrances */
  glazing: Placement[]
  /** door panels, flat against the wall */
  flat: Placement[]
  /** canopies and porticos, which shade the paving */
  canopies: Placement[]
  /** sign boards and name plates, grouped by what is written on them */
  boards: Map<Texture, Placement[]>
}

export function fittings(): Fittings {
  return { glazing: [], flat: [], canopies: [], boards: new Map() }
}

function board(fitted: Fittings, text: Texture, placement: Placement) {
  fitted.boards.set(text, [...(fitted.boards.get(text) ?? []), placement])
}

/** A shop: window, door panel, sign board and canopy. */
export function storefront(fitted: Fittings, bay: Bay, sign: Texture) {
  const at = frame(bay)
  const signY = GLASS_HEIGHT + 0.15 + SIGN_HEIGHT / 2
  fitted.glazing.push({
    matrix: box(at, [0, GLASS_HEIGHT / 2, 0.08], [bay.width - PIER, GLASS_HEIGHT, 0.16]),
  })
  fitted.flat.push({
    matrix: box(at, [0, GLASS_HEIGHT / 2, 0.18], [1.8, GLASS_HEIGHT - 0.5, 0.06]),
    color: CHROMA.shopfront.doorPanel,
  })
  board(fitted, sign, { matrix: box(at, [0, signY, 0.2], [bay.width - 0.2, SIGN_HEIGHT, 0.4]) })
  fitted.canopies.push({
    matrix: box(
      at,
      [0, signY + SIGN_HEIGHT / 2 + 0.2, CANOPY_DEPTH / 2],
      [bay.width, 0.2, CANOPY_DEPTH],
    ),
  })
}

/** A building's main door: dark double doors, glazed sides, a large name plate and a deep portico. */
export function entrance(fitted: Fittings, bay: Bay, plate: Texture) {
  const at = frame(bay)
  const plateY = GLASS_HEIGHT + 0.2 + PLATE_HEIGHT / 2
  const side = (bay.width - PIER - DOOR_WIDTH) / 2
  if (side > 0.3) {
    for (const s of [-1, 1]) {
      fitted.glazing.push({
        matrix: box(
          at,
          [(s * (DOOR_WIDTH + side)) / 2, GLASS_HEIGHT / 2, 0.08],
          [side, GLASS_HEIGHT, 0.16],
        ),
      })
    }
  }
  // Proud of the wall, not recessed: a recess would sit inside the massing and z-fight.
  fitted.flat.push({
    matrix: box(at, [0, DOOR_HEIGHT / 2, 0.1], [DOOR_WIDTH, DOOR_HEIGHT, 0.2]),
    color: PIGMENT.slate,
  })
  board(fitted, plate, {
    matrix: box(at, [0, plateY, 0.25], [bay.width - 0.2, PLATE_HEIGHT, 0.5]),
  })
  fitted.canopies.push({
    matrix: box(
      at,
      [0, plateY + PLATE_HEIGHT / 2 + 0.2, PORTICO_DEPTH / 2],
      [bay.width + 0.6, 0.3, PORTICO_DEPTH],
    ),
  })
}
