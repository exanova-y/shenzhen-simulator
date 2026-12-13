// The crown the far trees (levels 0 and 1, lodPlants.ts) wear: a cloud of leafy clumps, not a ball.
import { IcosahedronGeometry, Vector3 } from 'three'
import type { BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { seeded } from '../street/polygon.ts'

/**
 * Clumps as [x, y, z, radius] inside the unit ball the crown is scaled from: a broad, low core,
 * a ring of six round its waist, and a crown of three, so the silhouette is lumpy and the cel
 * bands fall clump by clump, the way light breaks up a real crown into masses of foliage. Kept
 * within the unit ball so the crown's footprint and accents (lodPlants.ts) still fit it.
 */
const CLUMPS: [number, number, number, number][] = [
  [0, 0, -0.15, 0.62],
  ...Array.from({ length: 6 }, (_, i): [number, number, number, number] => {
    const a = (i / 6) * Math.PI * 2 + 0.3
    return [0.5 * Math.cos(a), 0.5 * Math.sin(a), -0.05 + 0.12 * (i % 2), 0.42]
  }),
  ...Array.from({ length: 3 }, (_, i): [number, number, number, number] => {
    const a = (i / 3) * Math.PI * 2 + 1.1
    return [0.25 * Math.cos(a), 0.25 * Math.sin(a), 0.45, 0.4]
  }),
]
// How far each clump's surface is pushed in or out, as a share of its radius: enough that no
// clump reads as a sphere, little enough that it stays one mass.
const LUMP = 0.16

/** One geometry, built once: 10 clumps of 80 triangles, so 800 a tree, drawn instanced. */
export function canopy(): BufferGeometry {
  const random = seeded(73)
  const v = new Vector3()
  const clumps = CLUMPS.map(([x, y, z, r]) => {
    const clump = new IcosahedronGeometry(1, 1)
    const position = clump.getAttribute('position')
    // Displaced per vertex but welded by position, so the lumps do not tear the faces apart.
    const pushed = new Map<string, number>()
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i)
      const key = v
        .toArray()
        .map((n) => n.toFixed(3))
        .join()
      if (!pushed.has(key)) pushed.set(key, 1 + LUMP * (random() * 2 - 1))
      v.multiplyScalar(r * pushed.get(key)!).add(new Vector3(x, y, z))
      position.setXYZ(i, v.x, v.y, v.z)
    }
    clump.computeVertexNormals()
    return clump
  })
  return mergeGeometries(clumps)
}
