import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import type { InstancedMesh } from 'three'
import { inside, type Cell } from '../physics/index.ts'
import { laid } from '../physics/sinusoidalFerry.ts'
import { dataCentres, type Hall } from '../street/dataCentres.ts'
import type { Street } from '../street/types.ts'
import { Cranes } from './Cranes.tsx'
import { HALL_PARTS, HallPaint } from './HallParts.tsx'

const placed = (hall: Hall) =>
  new Matrix4().compose(
    new Vector3(hall.centre[0], hall.centre[1], hall.deck),
    new Quaternion().setFromEuler(new Euler(0, 0, hall.angle)),
    new Vector3(1, 1, 1),
  )

/** Every hall the cranes will lay, drawn in one batch per part; only those laid so far show. */
function Halls({ halls }: { halls: Hall[] }) {
  const meshes = useRef<(InstancedMesh | null)[]>([])
  useLayoutEffect(() => {
    const matrices = halls.map(placed)
    for (const mesh of meshes.current) {
      if (!mesh) continue
      matrices.forEach((m, i) => mesh.setMatrixAt(i, m))
      mesh.instanceMatrix.needsUpdate = true
      // Culling tests the sphere round every hall, laid or not, not round the one at the origin.
      mesh.count = halls.length
      mesh.computeBoundingSphere()
    }
  }, [halls])
  useFrame(({ clock }) => {
    const count = laid(clock.elapsedTime, halls.length)
    for (const mesh of meshes.current) if (mesh) mesh.count = count
  })
  return HALL_PARTS.map(({ geometry, paint }, k) => (
    <instancedMesh
      key={k}
      ref={(m) => void (meshes.current[k] = m)}
      args={[geometry, undefined, halls.length]}
      frustumCulled={false}
      castShadow
      receiveShadow
    >
      <HallPaint paint={paint} />
    </instancedMesh>
  ))
}

// m kept between a hall and the cell's edge, so no campus is cut by a seam of the torus.
const SEAM = 8

/**
 * Data centres going up on the roofs: cranes fly in from over the ends of the mall, each with a
 * server rack or a graphics card slung beneath it, and lower it in; a hall stands where it lands,
 * and the campuses fill a hall at a time.
 */
export function Construction({ street, cell }: { street: Street; cell: Cell | null }) {
  const halls = useMemo(
    () => dataCentres(street, (p) => !cell || inside(cell, p, SEAM)),
    [street, cell],
  )
  if (!cell || !halls.length) return null
  return (
    <>
      <Halls halls={halls} />
      <Cranes halls={halls} cell={cell} />
    </>
  )
}
