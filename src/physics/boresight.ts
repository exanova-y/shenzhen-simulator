// Whether the crosshair at the centre of the screen is on someone. A figure is
// taken as an upright cylinder: cheaper than a ray cast through every mesh of
// a cutout crowd, and close enough at arm's length.

/** Street axes: [east, north, up], metres. */
export type Vector = [number, number, number]

/** Where the walker's eye is and which way it looks (a unit vector), in street axes. */
export interface Sight {
  eye: Vector
  look: Vector
}

/** A standing figure: its feet, height and half-width. */
export interface Body {
  feet: Vector
  height: number
  radius: number
}

/**
 * Metres along the line of sight to `body`, or Infinity if the crosshair is not
 * on it. The offset to the feet is taken as given: on a torus pass the minimum
 * image (torus.ts) so a figure across the seam can be aimed at.
 */
export function boresight({ eye, look }: Sight, { feet, height, radius }: Body): number {
  const [dx, dy, dz] = [feet[0] - eye[0], feet[1] - eye[1], feet[2] - eye[2]]
  const level = look[0] ** 2 + look[1] ** 2
  // Looking straight down or up: the axis is never crossed side-on.
  if (level < 1e-6) return Infinity
  // Along the sight line, where it passes nearest the figure's vertical axis.
  const t = (dx * look[0] + dy * look[1]) / level
  if (t <= 0) return Infinity
  const miss = Math.hypot(dx - t * look[0], dy - t * look[1])
  const rise = t * look[2] - dz
  if (miss > radius || rise < 0 || rise > height) return Infinity
  return t
}

/** An upright rectangle, such as a shop window: the middle of its bottom edge, its run, its size. */
export interface Pane {
  base: Vector
  /** unit vector along the bottom edge, in the street plane */
  along: [number, number]
  width: number
  height: number
}

/**
 * Metres along the line of sight to where it crosses `pane`, or Infinity if the
 * crosshair is not on it. From either face: which side is outside is the caller's
 * business. As with boresight, pass the minimum image of `base` on a torus.
 */
export function intercept({ eye, look }: Sight, { base, along, width, height }: Pane): number {
  const normal = [-along[1], along[0]]
  const [dx, dy, dz] = [base[0] - eye[0], base[1] - eye[1], base[2] - eye[2]]
  const closing = look[0] * normal[0] + look[1] * normal[1]
  // Looking along the pane, edge-on: the line never crosses it.
  if (Math.abs(closing) < 1e-6) return Infinity
  const t = (dx * normal[0] + dy * normal[1]) / closing
  if (t <= 0) return Infinity
  const across = (t * look[0] - dx) * along[0] + (t * look[1] - dy) * along[1]
  const rise = t * look[2] - dz
  if (Math.abs(across) > width / 2 || rise < 0 || rise > height) return Infinity
  return t
}
