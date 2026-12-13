import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import type { Part } from '../../scene/models.ts'

// Only the part within reach merits geometric ridges. Stop short of the first
// boughs, where the model already spends most of its vertices.
const LIMIT = 22000
export const TRUNK = 0.38

/** Convert the quantized glTF into unit-height, Z-up space once, before instancing.
 * The outer batch uses the same bark coordinates but no extra triangles beyond
 * the relief fade. Both batches take the original GLB part as their input. */
export function barkMesh(part: Part, height: number, subdivide = true): BufferGeometry {
  const { position } = part.geometry.attributes
  const points: Vector3[] = []
  const weld = new Map<string, number>()
  // UV islands in the glTF duplicate positions. Join those before subdivision
  // so both sides of every seam get the same midpoint and displacement normal.
  const ids = Array.from({ length: position.count }, (_, i) => {
    const p = new Vector3().fromBufferAttribute(position, i).applyMatrix4(part.matrix)
    const key = p.toArray().join(',')
    if (!weld.has(key)) weld.set(key, points.push(p) - 1)
    return weld.get(key)!
  })
  const index = part.geometry.index
  let triangles = index ? Array.from(index.array, (i) => ids[i]) : ids

  // An edge decides for itself whether to split. Read cached midpoints even
  // after reaching the cap so the adjacent triangle still gets its half.
  const step2 = (0.045 / height) ** 2
  const finished: number[] = []
  for (let pass = 0; subdivide && pass < 6 && points.length < LIMIT; pass++) {
    const edges = new Map<number, number>()
    const midpoint = (a: number, b: number) => {
      const key = Math.min(a, b) * LIMIT + Math.max(a, b)
      const known = edges.get(key)
      if (known !== undefined) return known
      const p = points[a],
        q = points[b]
      const split =
        points.length < LIMIT && Math.min(p.z, q.z) < TRUNK && p.distanceToSquared(q) > step2
      if (!split) return -1
      const id = points.push(p.clone().lerp(q, 0.5)) - 1
      edges.set(key, id)
      return id
    }
    const next: number[] = []
    for (let i = 0; i < triangles.length; i += 3) {
      let a = triangles[i],
        b = triangles[i + 1],
        c = triangles[i + 2]
      let m = midpoint(a, b),
        n = midpoint(b, c),
        k = midpoint(c, a)
      if (m < 0 && n < 0 && k < 0) finished.push(a, b, c)
      else if (m >= 0 && n >= 0 && k >= 0) {
        next.push(a, m, k, m, b, n, k, n, c, m, n, k)
      } else {
        // Rotate until AB splits and CA stays intact. BC may do either.
        while (m < 0 || k >= 0) {
          ;[a, b, c] = [b, c, a]
          ;[m, n, k] = [n, k, m]
        }
        next.push(a, m, c)
        if (n < 0) next.push(m, b, c)
        else next.push(m, b, n, m, n, c)
      }
    }
    triangles = next
    if (!triangles.length) break
  }
  const mesh = new BufferGeometry()
  const vertices = new Float32BufferAttribute(points.length * 3, 3)
  points.forEach(({ x, y, z }, i) => vertices.setXYZ(i, x, y, z))
  mesh.setAttribute('position', vertices)
  mesh.setIndex(finished.concat(triangles))
  mesh.computeVertexNormals()
  mesh.computeBoundingSphere()
  mesh.boundingSphere!.radius += 0.015 / height
  return mesh
}
