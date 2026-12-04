import type { Cell } from '../physics/torus.ts'

/**
 * The torus's repeating cell, or null while the street is flat. Read every
 * frame by whatever picks a level of detail by distance, so that a plant or
 * face is drawn for its nearest image, not for the copy in the cell. Set by Scene.
 */
export const topology: { cell: Cell | null } = { cell: null }
