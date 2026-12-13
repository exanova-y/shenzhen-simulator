import { PLANTS } from '../chroma/gamut.ts'
import type { Species } from '../street/species.ts'
import type { Bark } from '../rendering/photoreal/bark.ts'

/**
 * How each species is drawn: its model, proportions and bark. Its colours (crown, leaf,
 * bloom, accent) are PLANTS in chroma/environs.ts, with GROUNDCOVER.
 */

/** How a species is drawn. Lengths are fractions of the plant's height. */
export interface Flora {
  /** file in public/models; none for a tree built in code (GreenerySpecies BUILT) */
  model?: string
  /** crown colour of the simple shapes */
  crown: string
  /** height of bare trunk below the crown */
  trunk: number
  /** crown radius */
  spread: number
  /** the model's foliage is painted red and must be turned green */
  redLeaves?: boolean
  /** the hue the model's green leaves take close up, at their own lightness (rendering/foliage.ts) */
  leaf?: string
  /** the scanned bark laid over the model's trunk and boughs (rendering/bark.ts) */
  bark?: Bark
  /** recolours the model's flower material, where it has one */
  bloom?: string
  /** blossoms or fruit dotted over the crown */
  accent?: { color: string; count: number; size: number }
}

export const FLORA: Record<Species, Flora> = {
  banyan: {
    model: 'banyan.glb',
    crown: PLANTS.banyan.crown,
    leaf: PLANTS.banyan.leaf,
    trunk: 0.28,
    spread: 0.4,
    // Leaves are LeafSet022 photographs (scripts/leafScatter.ts), already green.
    // Ficus microcarpa: smooth.
    bark: 'barkSmooth',
  },
  // Cinnamomum camphora: grey and deeply furrowed.
  camphor: {
    model: 'camphor.glb',
    crown: PLANTS.camphor.crown,
    leaf: PLANTS.camphor.leaf,
    trunk: 0.38,
    spread: 0.32,
    bark: 'barkPale',
  },
  orchid: {
    model: 'orchid.glb',
    crown: PLANTS.orchid.crown,
    leaf: PLANTS.orchid.leaf,
    trunk: 0.38,
    spread: 0.32,
    bark: 'barkSmooth',
    accent: { color: PLANTS.orchid.accent!, count: 34, size: 0.026 },
  },
  orange: {
    model: 'orange.glb',
    crown: PLANTS.orange.crown,
    leaf: PLANTS.orange.leaf,
    trunk: 0.3,
    spread: 0.34,
    bark: 'barkSmooth',
    accent: { color: PLANTS.orange.accent!, count: 26, size: 0.026 },
  },
  // Phoenix sylvestris from blender/scene2.blend (blender/palmGlb.py): fronds droop to 0.41 of
  // its height and reach 0.36 of it out from the trunk.
  palm: {
    model: 'palm.glb',
    crown: PLANTS.palm.crown,
    leaf: PLANTS.palm.leaf,
    trunk: 0.41,
    spread: 0.36,
    bark: 'barkPalm',
  },
  bougainvillea: {
    model: 'bougainvillea.glb',
    crown: PLANTS.bougainvillea.crown,
    leaf: PLANTS.bougainvillea.leaf,
    trunk: 0,
    spread: 0.62,
    bloom: PLANTS.bougainvillea.bloom,
  },
  // The model is a mound 2.2 m across and 0.9 m tall: spread is its radius over its height.
  pyrrosia: {
    model: 'pyrrosia.glb',
    crown: PLANTS.pyrrosia.crown,
    leaf: PLANTS.pyrrosia.leaf,
    trunk: 0,
    spread: 1.23,
  },
  // 1.05 m across and 0.59 m tall; its blossoms are in the model's own atlas, so no bloom.
  rhaphiolepis: {
    model: 'rhaphiolepis.glb',
    crown: PLANTS.rhaphiolepis.crown,
    leaf: PLANTS.rhaphiolepis.leaf,
    trunk: 0,
    spread: 0.89,
  },
  // 1.77 m across and 1.86 m tall; scarlet flower heads in its own atlas.
  ixora: {
    model: 'ixora.glb',
    crown: PLANTS.ixora.crown,
    leaf: PLANTS.ixora.leaf,
    trunk: 0,
    spread: 0.47,
  },
  // The same plant with yellow or violet flower heads (scripts/ixora.ts).
  ixoraYellow: {
    model: 'ixora-yellow.glb',
    crown: PLANTS.ixoraYellow.crown,
    leaf: PLANTS.ixoraYellow.leaf,
    trunk: 0,
    spread: 0.47,
  },
  ixoraPurple: {
    model: 'ixora-purple.glb',
    crown: PLANTS.ixoraPurple.crown,
    leaf: PLANTS.ixoraPurple.leaf,
    trunk: 0,
    spread: 0.47,
  },
  // Built in code (mangroveGeometry.ts): the crown's lumps reach 0.45 out and start halfway up.
  mangrove: {
    crown: PLANTS.mangrove.crown,
    trunk: 0.52,
    spread: 0.45,
  },
}
