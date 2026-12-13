// How far the painted land beyond the city reaches, and where the habitat ends. No rendering.

/**
 * Metres. The city is geometry; past it the land is only painted on the backdrop
 * (scene/hinterland.glsl.ts), so these are the distances of a picture, not of anything walked on.
 *
 * `slab` is half the map's side: on the flat street the meadow starts at the slab's edge.
 * `city` is where the meadow starts along an O'Neill cylinder: a little inside its horizon
 * (HORIZONS.oneill.far, 560 m), so the street dissolves into grass and not into sea.
 * `meadow` is how far the grass runs before the shore. Round the cylinder that divides the turn
 * in three: the way round is 1508 m, the city is the 500 m astride the mall, the meadow 250 m on
 * each flank is another 500, and the sea opposite the city, overhead from the street, is the
 * last 508. `endcap` is the glass end of the cylinder from the viewer, each way: near enough to
 * fill a quarter of the view (a 240 m radius at 1150 m is 24° across), far enough for meadow and
 * sea to lie in front of it. It keeps its distance as the viewer walks, like a rainbow, because
 * the street itself repeats without end.
 */
export const VISTA = { slab: 250, city: 500, meadow: 250, endcap: 1150 }
