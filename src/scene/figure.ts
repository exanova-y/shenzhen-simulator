// Proportions of the cutout person, in figure metres (stature 1), facing +x, z up.
// Shared by the body (Cutout.tsx) and the face (Eyes.tsx, Expression.tsx) so the
// features sit on the head they are drawn on.

/** The head: an ellipsoid with these radii (x depth, y width, z height), centred `height` up. */
export const HEAD = { height: 1.16, radii: [0.36, 0.42, 0.38] as [number, number, number] }

/** Where the face's features are placed from: the point between the eyes. */
export const FACE = { x: 0.33, z: 1.2 }

/** The mouth: height below FACE and width across. */
export const MOUTH = { z: -0.22, width: 0.12 }

/** Half the distance between the eye centres. */
export const EYE_GAP = 0.11

/**
 * Depth of the head's surface at a point on the face, measured from FACE.x:
 * how far forward a feature at (y, z) must sit to rest on the skin. Heights are
 * relative to FACE.z.
 */
export function skin(y: number, z: number): number {
  const [rx, ry, rz] = HEAD.radii
  const up = (FACE.z + z - HEAD.height) / rz
  return rx * Math.sqrt(Math.max(0, 1 - up * up - (y / ry) ** 2)) - FACE.x
}
