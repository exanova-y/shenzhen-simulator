import { BufferAttribute, BufferGeometry } from 'three'
import type { Mesh, Object3D } from 'three'

/**
 * Metres. Curvature moves vertices, not the straight edges between them, so a
 * 500 m ground triangle would stay flat while everything on it bends. Edges
 * this short sag under 2 cm at the radii in curvature.ts.
 */
const LIMIT = 6

const refined = new WeakMap<BufferGeometry, BufferGeometry>()
const done = new WeakSet<BufferGeometry>()

/**
 * The same surface cut into triangles no edge of which is longer than `limit`.
 * Every attribute is interpolated linearly, so the surface keeps its shape.
 */
export function refine(geometry: BufferGeometry, limit: number): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  // Position first, so the first three numbers of a vertex are where it is.
  const names = ['position', ...Object.keys(flat.attributes).filter((name) => name !== 'position')]
  const sizes = names.map((name) => flat.attributes[name].itemSize)
  const width = sizes.reduce((sum, size) => sum + size, 0)
  // One vertex: all its attributes end to end, position first.
  const vertex = (i: number) =>
    names.flatMap((name) => {
      const attribute = flat.attributes[name]
      return Array.from({ length: attribute.itemSize }, (_, k) => attribute.getComponent(i, k))
    })
  const out: number[] = []
  const length2 = (p: number[], q: number[]) =>
    (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2
  const middle = (p: number[], q: number[]) => p.map((value, k) => (value + q[k]) / 2)
  /**
   * Splits every edge longer than the limit at its middle, round after round.
   * Whether an edge splits depends on the edge alone, so the two triangles that
   * share it always agree: no vertex is left on one side of an edge only, which
   * the bend would pull away from the other side, opening a crack.
   */
  const subdivide = (triangles: number[][][]) => {
    for (let round = 0; round < 40; round++) {
      const next: number[][][] = []
      let changed = false
      for (const [a, b, c] of triangles) {
        const long = [length2(a, b), length2(b, c), length2(c, a)].map((e) => e > limit * limit)
        const splits = long.filter(Boolean).length
        if (splits === 0) {
          next.push([a, b, c])
          continue
        }
        changed = true
        if (splits === 3) {
          const [ab, bc, ca] = [middle(a, b), middle(b, c), middle(c, a)]
          next.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca])
          continue
        }
        // Turn the triangle (keeping its winding) so that a–b splits and, with
        // two splits, b–c too while c–a does not.
        const turn = splits === 1 ? long.indexOf(true) : (long.indexOf(false) + 1) % 3
        const [p, q, r] = turn === 0 ? [a, b, c] : turn === 1 ? [b, c, a] : [c, a, b]
        const pq = middle(p, q)
        if (splits === 1) next.push([p, pq, r], [pq, q, r])
        else {
          const qr = middle(q, r)
          next.push([pq, q, qr], [p, pq, qr], [p, qr, r])
        }
      }
      triangles = next
      if (!changed) break
    }
    for (const [a, b, c] of triangles) out.push(...a, ...b, ...c)
  }
  const result = new BufferGeometry()
  // Groups give a material to each range of triangles; refine each range in place.
  const whole = [{ start: 0, count: flat.attributes.position.count, materialIndex: 0 }]
  for (const { start, count, materialIndex } of flat.groups.length ? flat.groups : whole) {
    const first = out.length / width
    const triangles: number[][][] = []
    for (let i = start; i + 2 < start + count; i += 3)
      triangles.push([vertex(i), vertex(i + 1), vertex(i + 2)])
    subdivide(triangles)
    if (flat.groups.length) result.addGroup(first, out.length / width - first, materialIndex)
  }
  const count = out.length / width
  let offset = 0
  names.forEach((name, n) => {
    const size = sizes[n]
    const array = new Float32Array(count * size)
    for (let v = 0; v < count; v++)
      for (let k = 0; k < size; k++) array[v * size + k] = out[v * width + offset + k]
    result.setAttribute(name, new BufferAttribute(array, size))
    offset += size
  })
  result.computeBoundingSphere()
  return result
}

/**
 * Replaces each large mesh's geometry in the scene with a refined copy, once:
 * shared geometries are refined once and every mesh using them gets the copy.
 * Instanced meshes are left alone; their shapes are small and are placed by
 * matrices, which refinement would not reach.
 */
export function refineAll(scene: Object3D) {
  scene.traverse((node) => {
    const mesh = node as Mesh
    if (!mesh.isMesh || (mesh as { isInstancedMesh?: boolean }).isInstancedMesh) return
    // The indexed water grid already resolves the bend and carries wave weights.
    if (mesh.userData.backdrop || mesh.userData.waterGrid) return
    const geometry = mesh.geometry
    if (done.has(geometry)) return
    let copy = refined.get(geometry)
    if (!copy) {
      geometry.computeBoundingBox()
      const box = geometry.boundingBox!
      const span = Math.max(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z)
      if (span <= LIMIT || geometry.morphAttributes.position) {
        done.add(geometry)
        return
      }
      copy = refine(geometry, LIMIT)
      refined.set(geometry, copy)
      done.add(copy)
    }
    mesh.geometry = copy
  })
}
