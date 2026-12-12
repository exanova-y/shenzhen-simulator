import type { Camera, PerspectiveCamera } from 'three'

/**
 * Discrete detail for long, thin things (zipline cables), which a bounding ball
 * cannot judge: a 100 m cable has a 50 m ball but is a few centimetres thick.
 * Such a thing is drawn twice over, as a solid (userData.girth, its radius in
 * metres) and as a one-pixel stroke (the same, plus userData.hairline), and
 * one, the other or neither shows, by how wide it is on screen. Used for the
 * street as it stands (Zipline.tsx) and for every copy round the torus (cull.ts).
 */

// Device pixels across. From SOLID up it is drawn as it is. Below that a solid breaks into dashes
// against the sky in the ink look, so it is drawn as a one-pixel stroke, which rasterises
// unbroken; below HAIRLINE that stroke would be several times heavier than the thing, so neither.
const SOLID = 2
const HAIRLINE = 0.5

export type Tier = 'solid' | 'hairline' | 'none'

/** Device pixels per unit of distance-scaled size: on screen, `size / distance * focal` px. */
export function focal(camera: Camera, heightPixels: number): number {
  const fov = ((camera as PerspectiveCamera).fov ?? 70) * (Math.PI / 180)
  return heightPixels / (2 * Math.tan(fov / 2))
}

/** How a thing of this radius is drawn at `distance` metres, its nearest. */
export function tier(radius: number, distance: number, pixels: number): Tier {
  const across = (2 * radius * pixels) / distance
  return across >= SOLID ? 'solid' : across >= HAIRLINE ? 'hairline' : 'none'
}

/** Whether the drawing tagged with these userData is the one for this tier. */
export function drawsAs(userData: Record<string, unknown>, chosen: Tier): boolean {
  return chosen === (userData.hairline ? 'hairline' : 'solid')
}
