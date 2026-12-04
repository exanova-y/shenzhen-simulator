import type { Species } from '../street/species.ts'

/** How a species is drawn. Lengths are fractions of the plant's height. */
export interface Flora {
  /** file in public/models */
  model: string
  /** crown colour of the simple shapes */
  crown: string
  /** height of bare trunk below the crown */
  trunk: number
  /** crown radius */
  spread: number
  /** the model's foliage is painted red and must be turned green */
  redLeaves?: boolean
  /** recolours the model's flower material, where it has one */
  bloom?: string
  /** blossoms or fruit dotted over the crown */
  accent?: { color: string; count: number; size: number }
}

export const FLORA: Record<Species, Flora> = {
  banyan: { model: 'banyan.glb', crown: '#7fa55e', trunk: 0.28, spread: 0.4, redLeaves: true },
  camphor: { model: 'camphor.glb', crown: '#a3c46c', trunk: 0.38, spread: 0.32 },
  orchid: {
    model: 'orchid.glb',
    crown: '#8fb862',
    trunk: 0.38,
    spread: 0.32,
    accent: { color: '#d77fc4', count: 34, size: 0.026 },
  },
  orange: {
    model: 'orange.glb',
    crown: '#5f8f52',
    trunk: 0.3,
    spread: 0.34,
    accent: { color: '#f08c2e', count: 26, size: 0.026 },
  },
  palm: { model: 'palm.glb', crown: '#7fa890', trunk: 0.8, spread: 0.2 },
  bougainvillea: {
    model: 'bougainvillea.glb',
    crown: '#d6336c',
    trunk: 0,
    spread: 0.62,
    bloom: '#e0407a',
  },
}

/**
 * Level of detail: 0 is one plain ball per crown, 1 adds texture and accents,
 * 2 is the full model. 'auto' picks by distance from the camera.
 */
export type Detail = 'auto' | 0 | 1 | 2
/** Camera distances, in metres, beyond which 'auto' drops to level 1 and then 0. */
export const DETAIL_RANGE = [80, 240]
/**
 * The same on a torus, where nothing past the horizon (physics/horizon.ts) is
 * drawn: closer in, so that all three levels are in use inside it, and the
 * models, which are most of the triangles, are fewer.
 */
export const DETAIL_RANGE_TORUS = [60, 150]
