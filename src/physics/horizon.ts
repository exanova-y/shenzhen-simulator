// How far the torus street is drawn. No rendering.

/**
 * Metres from the viewer, measured as drawn (round the bend). Things begin to
 * dissolve into the sky at `near` and are gone at `far`; nothing beyond `far`
 * is drawn at all.
 *
 * `far` is a little over the cell's shorter period (360 m), so the street is
 * seen once round and no further. A plant drawn in full detail (within 60 m)
 * has its next copy at least 300 m off, where it is four fifths dissolved, so
 * one level of detail per plant, chosen for its nearest copy, serves every copy
 * on screen. It also keeps the work down: from most places only the cell and
 * two or three neighbours are in reach, not all eight.
 */
export const HORIZON = { near: 130, far: 364 }
