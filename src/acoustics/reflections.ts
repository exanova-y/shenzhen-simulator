/**
 * First-order reflections off the street's facades by the image-source method:
 * a wall mirrors the speaker into an image behind it, and the echo travels the
 * straight line from that image to the ear, bouncing where the line crosses
 * the wall. The echo exists only if that crossing is on the wall itself and
 * below its roof. Street coordinates (x east, y north), metres. No Web Audio.
 */
import type { Point, Street } from '../street/types.ts'

export interface Wall {
  a: Point
  b: Point
  /** roof height, m */
  height: number
  /** index among all facades, so an echo keeps its identity frame to frame */
  id: number
}

export interface Echo {
  wall: number
  /** the mirrored speaker */
  image: Point
  /** where the echo bounces off the wall, in plan */
  hit: Point
  /** total path length speaker → wall → ear, m, including the height difference */
  path: number
}

export const SOUND = 343 // m/s

/** Low-pass cutoff for air over `distance` m: high frequencies die first. */
export const air = (distance: number) =>
  Math.max(2500, Math.min(20000, 20000 * Math.exp(-distance / 25)))

const SHORTEST = 3 // m; walls shorter than this are corners and columns, not facades

/** Every footprint edge long enough to be a facade. */
export function facades(street: Street): Wall[] {
  const walls: Wall[] = []
  for (const { footprint, height } of street.buildings)
    footprint.forEach((a, i) => {
      const b = footprint[(i + 1) % footprint.length]
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) >= SHORTEST)
        walls.push({ a, b, height, id: walls.length })
    })
  return walls
}

interface Options {
  /** how many echoes to keep, shortest first */
  count: number
  /** longest path kept, m */
  reach: number
  /**
   * Walls nearer the speaker than this are its own backing wall: what they
   * reflect arrives with the direct sound and is part of how the cabinet sounds.
   */
  backing: number
  /** heights of the speaker and the ear, m */
  heights: [number, number]
}

/** The strongest first-order echoes of `source` heard at `ear`, shortest path first. */
export function echoes(source: Point, ear: Point, walls: Wall[], options: Options): Echo[] {
  const { count, reach, backing, heights } = options
  const rise = heights[1] - heights[0]
  const found: Echo[] = []
  for (const { a, b, height, id } of walls) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    const along: Point = [(b[0] - a[0]) / length, (b[1] - a[1]) / length]
    const normal: Point = [-along[1], along[0]]
    const side = (p: Point) => (p[0] - a[0]) * normal[0] + (p[1] - a[1]) * normal[1]
    const s = side(source)
    const e = side(ear)
    // Both in front of the wall, and the speaker clear of its own backing wall.
    if (s * e <= 0 || Math.abs(s) < backing) continue
    const image: Point = [source[0] - 2 * s * normal[0], source[1] - 2 * s * normal[1]]
    const flat = Math.hypot(image[0] - ear[0], image[1] - ear[1])
    const path = Math.hypot(flat, rise)
    if (path > reach) continue
    // Where the ear-to-image line crosses the wall, as a share of the way from the ear.
    const t = e / (e + s)
    const hit: Point = [ear[0] + t * (image[0] - ear[0]), ear[1] + t * (image[1] - ear[1])]
    const u = (hit[0] - a[0]) * along[0] + (hit[1] - a[1]) * along[1]
    const z = heights[1] - t * rise
    if (u < 0 || u > length || z > height) continue
    found.push({ wall: id, image, hit, path })
  }
  return found.sort((p, q) => p.path - q.path).slice(0, count)
}
