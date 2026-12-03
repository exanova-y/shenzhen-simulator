import type { Period } from '../physics/torus.ts'

/**
 * Whether the street is currently a torus, and its period. Read every frame by
 * whatever picks a level of detail by distance, so that a plant or face is
 * drawn for its nearest image, not for the copy in the central slab. Set by Scene.
 */
export const topology: { period: Period | null } = { period: null }
