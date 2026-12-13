// How far the torus street is drawn. No rendering.

/**
 * Metres from the viewer, measured as drawn (round the bend). Things begin to
 * dissolve into the sky at `near` and are gone at `far`; nothing beyond `far`
 * is drawn at all. `rows` is how many copies of the cell are drawn each way
 * along the mall, `columns` each way across it.
 *
 * Torus: `far` is a little over the cell's shorter period (360 m), so the
 * street is seen once round and no further. A plant drawn in full detail
 * (within 60 m) has its next copy at least 300 m off, where it is four fifths
 * dissolved, so one level of detail per plant, chosen for its nearest copy,
 * serves every copy on screen. It also keeps the work down: from most places
 * only the cell and two or three neighbours are in reach, not all eight.
 *
 * O'Neill cylinder: the far side is a chord of up to 480 m (2 × the 240 m
 * radius) overhead, past the torus's whole horizon, so the habitat was mostly
 * haze above. The haze starts at 280 m, so the far side shows about
 * three-fifths clear, and it is complete at 560 m. The city is one strip of the
 * cylinder, not the whole of it: no copies across (the 500 m cell is a third
 * of the 1508 m way round) and one row each way along, three cells of street.
 * Round the rest the wall is painted meadow, sea and a window on the stars
 * (scene/endcap.glsl.ts), which the street's ends dissolve into.
 */
export const HORIZONS = {
  torus: { near: 130, far: 364, rows: 1, columns: 1 },
  oneill: { near: 280, far: 560, rows: 1, columns: 0 },
}

/** The horizon in force: the torus's until inhabit() (bend.ts) swaps it. */
export const HORIZON = { ...HORIZONS.torus }
