import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { DoubleSide, RingGeometry, Vector3 } from 'three'
import type { Group } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { beacon, confine, sight } from '../physics/index.ts'
import { PIGMENT } from '../chroma/palette.ts'
import type { Terrain } from './terrain.ts'

// Metres. Wide enough to find from across the cylinder (600 m off it is still ~25 px), and
// drawn in dashes so it reads as a mark laid on the place, not a thing standing there.
const RADIUS = 6
const STROKE = 0.7
const DASHES = 16
const LIFT = 0.08 // off the surface, so it does not flicker into the paving
// Metres out from a wall where the flight ends: clear of it by more than the body's half width.
const CLEAR = 0.6
const look = new Vector3()
const facing = new Vector3()
// The ring's own face: RingGeometry lies in xy, facing +z, which is up in the street's frame.
const FLAT = new Vector3(0, 0, 1)

/**
 * The beacon on the O'Neill cylinder: a double click marks the place under the crosshair, shown
 * as a dashed ring, and Space flies there (walker.ts, homing.ts). Within the street's group, so
 * its coordinates are the street's (x east, y north, z up).
 */
export function Beacon({ terrain }: { terrain: Terrain }) {
  const { gl, camera } = useThree()
  const ring = useRef<Group>(null)
  const dashes = useMemo(() => {
    const sweep = (2 * Math.PI) / DASHES
    const parts = Array.from(
      { length: DASHES },
      (_, i) => new RingGeometry(RADIUS - STROKE, RADIUS, 3, 1, i * sweep, sweep * 0.55),
    )
    return mergeGeometries(parts)
  }, [])

  useEffect(() => {
    const { cell, extent } = terrain
    if (!cell) return
    const mark = () => {
      camera.getWorldDirection(look)
      // The cell's frame in world xz, as images.ts and cull.ts have it: along the mall, across it.
      const [a0, a1] = [Math.cos(cell.angle), -Math.sin(cell.angle)]
      const ray: [number, number, number] = [
        look.x * a0 + look.z * a1,
        -look.x * a1 + look.z * a0,
        look.y,
      ]
      // Flat offsets from the viewer back to a place in the cell: rotate out of the mall's
      // frame, then wrap (the modulus) so a point on another copy is read where it repeats.
      // Street y north is world −z.
      const { x, z } = camera.position
      // Out of the mall's frame into the street plane (east, north), still unwrapped.
      const turn = (along: number, across: number): [number, number] => [
        a0 * along - a1 * across,
        -(a1 * along + a0 * across),
      ]
      const place = (along: number, across: number) => {
        const [east, north] = turn(along, across)
        return confine([x + east, -z + north], extent, cell)
      }
      // Paving at least: over the canal the floor is its bed, and the water reads as ground.
      const top = (along: number, across: number) =>
        Math.max(0, terrain.relief.floor(place(along, across), Infinity))
      const hit = sight(camera.position.y, ray, top)
      if (!hit) return
      const { along, across, height, normal } = hit
      // The flight keeps the way it was aimed (homing.ts Beacon) and ends a little out from a
      // wall, in the air; the ring sits where the mark wraps to, on the surface.
      const end = turn(along + CLEAR * normal[0], across + CLEAR * normal[1])
      const facing = turn(normal[0], normal[1])
      Object.assign(beacon, {
        target: place(along, across),
        height,
        normal: [facing[0], facing[1], normal[2]],
        from: [x, -z],
        offset: end,
      })
    }
    gl.domElement.addEventListener('dblclick', mark)
    return () => {
      gl.domElement.removeEventListener('dblclick', mark)
      beacon.target = null
    }
  }, [gl, camera, terrain])

  useFrame(() => {
    const group = ring.current
    if (!group) return
    const target = beacon.target
    group.visible = !!target
    if (target) {
      // Lying on the surface aimed at: flat on a roof or the ground, upright against a wall.
      const [east, north, up] = beacon.normal
      group.position.set(
        target[0] + LIFT * east,
        target[1] + LIFT * north,
        beacon.height + LIFT * up,
      )
      group.quaternion.setFromUnitVectors(FLAT, facing.set(east, north, up))
    }
  })

  return (
    <group ref={ring} visible={false}>
      <mesh geometry={dashes}>
        {/* Unlit, so it reads the same in a tower's shadow as in the sun. */}
        <meshBasicMaterial color={PIGMENT.vermilion} side={DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  )
}
