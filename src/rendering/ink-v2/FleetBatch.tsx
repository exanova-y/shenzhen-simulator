import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Color, Matrix4 } from 'three'
import type { InstancedMesh } from 'three'
import { CHROMA } from '../../chroma/gamut.ts'
import type { Rigged } from './stallRigging.ts'

const tint = new Color()
const placed = new Matrix4()

/**
 * Batch.tsx for things carried on moving boats: one geometry drawn at many places in one draw
 * call, each copy fixed in its boat's frame and the boats' matrices (`boats`, mutated by the
 * caller) read every frame. Colours are written once; matrices every frame, as the boats move.
 */
export function FleetBatch({
  items,
  boats,
  castShadow,
  children,
}: {
  items: Rigged[]
  boats: Matrix4[]
  castShadow?: boolean
  children: ReactNode
}) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const batch = mesh.current
    if (!batch || !items.some((item) => item.color)) return
    items.forEach(({ color }, i) => batch.setColorAt(i, tint.set(color ?? CHROMA.batch.untinted)))
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true
  }, [items])
  useFrame(() => {
    const batch = mesh.current
    if (!batch) return
    items.forEach(({ boat, matrix }, i) =>
      batch.setMatrixAt(i, placed.multiplyMatrices(boats[boat], matrix)),
    )
    batch.instanceMatrix.needsUpdate = true
    // Culling tests the sphere round every copy; the copies move, so it is redrawn with them.
    batch.computeBoundingSphere()
  })
  if (!items.length) return null
  return (
    <instancedMesh
      key={items.length}
      ref={mesh}
      args={[undefined, undefined, items.length]}
      castShadow={castShadow}
    >
      {children}
    </instancedMesh>
  )
}
