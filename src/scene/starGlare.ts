import { Float32BufferAttribute, PlaneGeometry, Vector3 } from 'three'
import type { Matrix4, Quaternion } from 'three'
import { FLARE, hubLight } from '../rendering/ink/hubFlare.ts'

// Both axes end at the same faint intensity. The rail adds several overlapping
// halos, so give each one a fraction of the hub's full brightness.
export const GLARE_WIDTH = FLARE.upright / FLARE.level
export const GLARE_OPACITY = 0.085
export function glareAt(x: number, y: number) {
  if (Math.abs(x) >= GLARE_WIDTH / 2 || Math.abs(y) >= 0.5) return 0
  return hubLight(2 * x, 2 * y)
}

/** A cubic grid concentrates vertices along the thin arms. Vertex light works
 * with both renderers and leaves the street's curvature shader intact. */
export function glareGeometry() {
  const grid = new PlaneGeometry(1, 1, 48, 48)
  const position = grid.getAttribute('position')
  const values = new Float32BufferAttribute(new Float32Array(position.count * 3), 3)
  for (let i = 0; i < position.count; i++) {
    const x = 4 * GLARE_WIDTH * position.getX(i) ** 3
    const y = 4 * position.getY(i) ** 3
    const light = glareAt(x, y)
    position.setXY(i, x, y)
    values.setXYZ(i, light, light, light)
  }
  grid.setAttribute('color', values)
  // Avoid shading a screenful of empty corners on every overlapping flare.
  const indices = grid.getIndex()!.array
  const kept: number[] = []
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2]
    if (Math.max(values.getX(a), values.getX(b), values.getX(c)) > 0.001) kept.push(a, b, c)
  }
  grid.setIndex(kept)
  return grid
}

const size = new Vector3()
export function poseStar(matrix: Matrix4, facing: Quaternion, at: Vector3, height: number) {
  return matrix.compose(at, facing, size.setScalar(height))
}
