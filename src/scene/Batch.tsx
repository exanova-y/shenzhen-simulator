import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Color } from 'three'
import type { InstancedMesh, Matrix4 } from 'three'
import { CHROMA } from '../chroma/gamut.ts'

/** Where one copy of a batch's geometry goes, and its tint if the batch is tinted. */
export interface Placement {
  matrix: Matrix4
  color?: string
}

interface BatchProps {
  items: Placement[]
  castShadow?: boolean
  receiveShadow?: boolean
  /** geometry and material, as for a mesh */
  children: ReactNode
}

const tint = new Color()

/**
 * One geometry drawn at many places in a single draw call. The geometry is
 * stored once; each copy costs a matrix (and a colour). For things that never
 * move: placements are written when they change, not every frame.
 */
export function Batch({ items, castShadow, receiveShadow, children }: BatchProps) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const batch = mesh.current
    if (!batch) return
    const tinted = items.some((item) => item.color)
    items.forEach(({ matrix, color }, i) => {
      batch.setMatrixAt(i, matrix)
      if (tinted) batch.setColorAt(i, tint.set(color ?? CHROMA.batch.untinted))
    })
    batch.instanceMatrix.needsUpdate = true
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true
    // Culling tests the sphere round every copy, not round the base geometry.
    batch.computeBoundingSphere()
  }, [items])
  if (!items.length) return null
  return (
    // Capacity is fixed at creation, so a different count needs a new mesh.
    <instancedMesh
      key={items.length}
      ref={mesh}
      args={[undefined, undefined, items.length]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    >
      {children}
    </instancedMesh>
  )
}
