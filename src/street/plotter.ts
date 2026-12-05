/**
 * Plots on a roof: whether a turned rectangle fits on a deck, clear of what
 * already stands there. Shared by the solar arrays and the shacks. No three.js.
 */
import { massing } from './buildingSections.ts'
import { contains } from './polygon.ts'
import type { Building, Point } from './types.ts'

/** Corners of a `width` × `depth` rectangle about `centre`, its width turned `angle` from east. */
export function rectangle(centre: Point, angle: number, width: number, depth: number): Point[] {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([u, v]): Point => {
    const [x, y] = [(u * width) / 2, (v * depth) / 2]
    return [centre[0] + x * cos - y * sin, centre[1] + x * sin + y * cos]
  })
}

/** From local (along width, along depth) to street metres. */
export function local(centre: Point, angle: number, [x, y]: Point): Point {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  return [centre[0] + x * cos - y * sin, centre[1] + x * sin + y * cos]
}

/** The plant room on the roof, which nothing else may share. */
export function plantRoom(building: Building): Point[] | null {
  const tier = massing(building).find((t) => t.part === 'roof' && t.base > building.height)
  return tier?.ring ?? null
}

const PROBE = 0.5 // m between samples

/**
 * True if the rectangle lies on the deck, `margin` in from its edge, and
 * touches none of the taken rings. Tested by sampling a grid: exact polygon
 * clipping buys nothing at half-metre roof furniture.
 */
export function fits(
  deck: Point[],
  centre: Point,
  angle: number,
  [width, depth]: [number, number],
  taken: Point[][],
  margin = 0.8,
): boolean {
  const [w, d] = [width + 2 * margin, depth + 2 * margin]
  const [nx, ny] = [Math.ceil(w / PROBE), Math.ceil(d / PROBE)]
  for (let i = 0; i <= nx; i++) {
    for (let j = 0; j <= ny; j++) {
      const p = local(centre, angle, [(i / nx - 0.5) * w, (j / ny - 0.5) * d])
      if (!contains(deck, p)) return false
      // The margin keeps a path round the edge of the roof, but not between neighbours.
      const inner = i > 0 && i < nx && j > 0 && j < ny
      if (inner && taken.some((ring) => contains(ring, p))) return false
    }
  }
  // A small taken ring (a mast) can sit between samples; test its corners too.
  const body = rectangle(centre, angle, width, depth)
  return !taken.some((ring) => ring.some((q) => contains(body, q)))
}
