// What a stall sampan carries, as parts in its own frame (boat metres: bow +x, the shop's side
// +y, z up from the water), each tagged with the boat it rides: StallSampans.tsx moves the boats.
import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import type { Texture } from 'three'
import { STALL, type Stall } from '../../street/stalls.ts'
import { GRIP, parts, type Shape, type Vec } from './hawkerAnatomy.ts'
import { CHROMA } from '../../chroma/gamut.ts'

const V = CHROMA.vendors
export const KEEL = -0.15 // m below the water the hull's bottom sits
export const DEPTH = 0.5 // m, keel to gunwale
const DECK = KEEL + DEPTH - 0.06
const ROOF = DECK + 1.95
// The small sampan's hull (physics/deck.ts) stretched to a stall's length and beam.
const STRETCH: Vec = [STALL.half / 2.2, STALL.beam / 0.65, 1]
// Facing out of the boat's −y side: to the walkway when moored, away from the shop.
const OUTWARD = -Math.PI / 2
const KEEPER: Vec = [0.5, -0.3, DECK]

/** One part on one boat: which boat, where on it, and its tint if the batch is tinted. */
export interface Rigged {
  boat: number
  matrix: Matrix4
  color?: string
}

export interface Rigging {
  hulls: Rigged[]
  wood: Rigged[]
  canopies: Rigged[]
  wares: Rigged[]
  figures: Record<Shape, Rigged[]>
  signs: Map<Texture, Rigged[]>
}

const at = new Vector3()
const turn = new Quaternion()
const size = new Vector3()
/** A local matrix: translate, then rotate (XYZ, as a mesh's rotation), then scale. */
function local(position: Vec, rotation: Vec = [0, 0, 0], scale: Vec = [1, 1, 1]) {
  turn.setFromEuler(new Euler(...rotation))
  return new Matrix4().compose(at.set(...position), turn, size.set(...scale))
}

/** Every stall's hull, deck, canopy, sign and keeper, in boat frames; `textures[signOf(bay)]` is its sign. */
export function rig(stalls: Stall[], sign: (bay: number) => Texture): Rigging {
  const rigging: Rigging = {
    hulls: [],
    wood: [],
    canopies: [],
    wares: [],
    figures: { ball: [], cube: [], torso: [], limb: [] },
    signs: new Map(),
  }
  const [aft, fore] = STALL.canopy
  stalls.forEach((stall, boat) => {
    rigging.hulls.push({ boat, matrix: local([0, 0, KEEL], [0, 0, 0], STRETCH) })
    const deck: Vec = [STALL.half * 1.5, STALL.beam * 1.5, 0.05]
    rigging.wood.push({ boat, matrix: local([0, 0, DECK], [0, 0, 0], deck) })
    for (const x of [aft + 0.1, fore - 0.1])
      for (const y of [-1, 1]) {
        const post: Vec = [x, y * (STALL.beam - 0.15), (DECK + ROOF) / 2]
        rigging.wood.push({ boat, matrix: local(post, [0, 0, 0], [0.07, 0.07, ROOF - DECK]) })
      }
    const roof: Vec = [fore - aft + 0.3, 2 * STALL.beam + 0.2, 0.08]
    rigging.canopies.push({ boat, matrix: local([(aft + fore) / 2, 0, ROOF], [0, 0, 0], roof) })
    // The shop's board, stood on the canopy and turned so its printed face looks out.
    const board = local([(aft + fore) / 2, 0, ROOF + 0.4], [Math.PI / 2, 0, 0], [2.4, 0.6, 0.06])
    const text = sign(stall.bay)
    rigging.signs.set(text, [...(rigging.signs.get(text) ?? []), { boat, matrix: board }])
    // The keeper: every part of the figure, through the spot on deck and the facing.
    const h = stall.hawker
    const look = {
      pose: h.pose,
      cut: h.cut,
      skin: V.skins[h.skin],
      hair: h.cut === 'cap' ? V.cloths[h.apron ?? h.top] : V.tresses[h.tress],
      top: V.cloths[h.top],
      bottom: V.cloths[h.bottom],
      apron: h.apron && V.cloths[h.apron],
      eyes: V.eyeWhite,
      ink: V.ink,
    }
    const keeper = local(KEEPER, [0, 0, OUTWARD])
    const on = (m: Matrix4) => new Matrix4().multiplyMatrices(keeper, m)
    for (const part of parts(look))
      rigging.figures[part.shape].push({
        boat,
        matrix: on(local(part.at, part.turn, part.scale)),
        color: part.color,
      })
    if (h.pose === 'offer') {
      const s = GRIP.scale * 0.35
      rigging.wares.push({ boat, matrix: on(local(GRIP.at, [0, 0, 0], [s, s * 1.4, s * 0.5])) })
    }
  })
  return rigging
}
