// The curved torus's shape: where a point of the flat street is drawn. No rendering.

/**
 * Radii of the torus the street is drawn on, metres: the circle along the mall
 * and the tube across it. The viewer stands on the inside, so the street
 * climbs away in every direction and closes overhead, as a city folded over
 * itself. Far larger than a torus whose circumferences equal the cell (57 m
 * and 80 m): the tallest tower is 292 m and must stay short of the axis.
 * Read live by bend() and the vertex shader; inhabit() swaps the habitat.
 */
export const CURVATURE = { along: 320, across: 640 }

/**
 * The two space habitats the street can be drawn as. A Stanford torus bends it
 * both ways. An O'Neill cylinder leaves the mall straight (along 0: no bend)
 * and rolls it into a tube round an axis overhead running with the mall, so
 * the city climbs both sides and arches over. Its radius is small enough that
 * the far side shows above inside the 364 m horizon (a chord is at most 2R);
 * the one 292 m tower is taller than that, so its top is held at the core.
 */
export const HABITATS = {
  torus: { along: 320, across: 640 },
  oneill: { along: 0, across: 200 },
}
export type Habitat = keyof typeof HABITATS

/** Draws the street as `habitat` from now on. */
export function inhabit(habitat: Habitat) {
  Object.assign(CURVATURE, HABITATS[habitat])
}

/** Metres. Nothing is drawn nearer the axis than this, where a taller thing would turn inside out. */
export const CORE = 5

/** Radians. Just short of half a turn, past which a point would come back round. */
export const HALF_TURN = 3.1

export type Triple = [along: number, across: number, height: number]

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
  // height is distance in from that circle. R of 0 is a straight mall (O'Neill).
  const straight = CURVATURE.along <= 0
  const t = straight ? 0 : held(along / CURVATURE.along)
  const r = Math.max(CORE, CURVATURE.along - height)
  const risen = straight ? height : CURVATURE.along - r * Math.cos(t)
  // Across it, the tube: a second circle, wrapped round the first.
  const p = held(across / CURVATURE.across)
  const q = Math.max(CORE, CURVATURE.across - risen)
  const drawnAlong = straight ? along : r * Math.sin(t)
  return [drawnAlong, q * Math.sin(p), CURVATURE.across - q * Math.cos(p)]
}

/**
 * Where a drawn point is on the flat street, for an O'Neill cylinder: bend() run backwards. The
 * roll across the mall is a turn about the axis R overhead, so it is undone with an angle and a
 * radius, not a matrix: the angle round the axis, times R, is the distance across; the distance
 * in from the ground circle is the height. Null on a Stanford torus, bent both ways at once.
 */
export function unbend([along, across, up]: Triple): Triple | null {
  if (CURVATURE.along > 0) return null
  const R = CURVATURE.across
  return [along, Math.atan2(across, R - up) * R, R - Math.hypot(across, R - up)]
}
