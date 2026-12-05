// The curved torus's shape: where a point of the flat street is drawn. No rendering.

/**
 * Radii of the torus the street is drawn on, metres: the circle along the mall
 * and the tube across it. The viewer stands on the inside, so the street
 * climbs away in every direction and closes overhead, as a city folded over
 * itself. Far larger than a torus whose circumferences equal the cell (57 m
 * and 80 m): the tallest tower is 292 m and must stay short of the axis.
 */
export const CURVATURE = { along: 320, across: 640 }

/** Metres. Nothing is drawn nearer the axis than this, where a taller thing would turn inside out. */
export const CORE = 5

/** Radians. Just short of half a turn, past which a point would come back round. */
export const HALF_TURN = 3.1

type Triple = [along: number, across: number, height: number]

const held = (angle: number) => Math.max(-HALF_TURN, Math.min(HALF_TURN, angle))

/**
 * Where a point is drawn, given where it is on the flat street: metres along
 * and across the mall from the viewer, and its height above the ground. The
 * viewer's own ground point stays put; everything else is carried up round
 * the inside of the torus. The vertex shader in scene/curvature.ts does the
 * same sum on the GPU.
 */
export function bend([along, across, height]: Triple): Triple {
  // Along the mall the ground is a circle of radius R whose centre is overhead;
  // height is distance in from that circle.
  const t = held(along / CURVATURE.along)
  const r = Math.max(CORE, CURVATURE.along - height)
  const risen = CURVATURE.along - r * Math.cos(t)
  // Across it, the tube: a second circle, wrapped round the first.
  const p = held(across / CURVATURE.across)
  const q = Math.max(CORE, CURVATURE.across - risen)
  return [r * Math.sin(t), q * Math.sin(p), CURVATURE.across - q * Math.cos(p)]
}
