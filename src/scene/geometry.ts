import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Path, Shape } from 'three'
import type { Point } from '../street/types.ts'

function trace<T extends Path>(path: T, ring: Point[]): T {
  ring.forEach(([x, y], i) => (i === 0 ? path.moveTo(x, y) : path.lineTo(x, y)))
  path.closePath()
  return path
}

/** A filled outline; each hole must lie wholly inside it. */
export function toShape(ring: Point[], holes: Point[][] = []): Shape {
  const shape = trace(new Shape(), ring)
  for (const hole of holes) shape.holes.push(trace(new Path(), hole))
  return shape
}

/** Flat strip of the given width along a polyline, in the z = 0 plane. */
export function toRibbon(line: Point[], width: number): BufferGeometry {
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  let travelled = 0
  line.forEach(([x, y], i) => {
    if (i > 0) travelled += Math.hypot(x - line[i - 1][0], y - line[i - 1][1])
    // u counts ribbon-widths along the strip, so a square texture is not stretched.
    uvs.push(travelled / width, 0, travelled / width, 1)
    // Offset along the normal of the chord between neighbours: a cheap miter.
    const [ax, ay] = line[Math.max(i - 1, 0)]
    const [bx, by] = line[Math.min(i + 1, line.length - 1)]
    const span = Math.hypot(bx - ax, by - ay) || 1
    const nx = (-(by - ay) / span) * (width / 2)
    const ny = ((bx - ax) / span) * (width / 2)
    positions.push(x + nx, y + ny, 0, x - nx, y - ny, 0)
    if (i > 0) {
      const k = i * 2
      indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function centroid(ring: Point[]): Point {
  const sum = ring.reduce(([sx, sy], [x, y]) => [sx + x, sy + y], [0, 0])
  return [sum[0] / ring.length, sum[1] / ring.length]
}

/**
 * A box whose UVs are in metres on every face, for tiles drawn to a real size (the glass tile is
 * 8 m, textures.ts). BoxGeometry spans each face 0..1 whatever its size, which would stretch a
 * tile along a long, thin part such as a bridge's parapet.
 */
export function metredBox(width: number, height: number, depth: number): BoxGeometry {
  const box = new BoxGeometry(width, height, depth)
  const uv = box.getAttribute('uv')
  // Faces in BoxGeometry's order (+x, −x, +y, −y, +z, −z), four vertices each: the face's u and v sides.
  const sides = [
    depth,
    height,
    depth,
    height,
    width,
    depth,
    width,
    depth,
    width,
    height,
    width,
    height,
  ]
  for (let i = 0; i < uv.count; i++) {
    const face = Math.floor(i / 4)
    uv.setXY(i, uv.getX(i) * sides[face * 2], uv.getY(i) * sides[face * 2 + 1])
  }
  return box
}
