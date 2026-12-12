import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import type { Group } from 'three'
import { variantAt, type Variant } from '../street/alternation.ts'
import { members } from './variants.ts'

/** What only one street has: drawn in copies showing it, hidden in the others. */
export function OnlyIn({ variant, children }: { variant: Variant; children: ReactNode }) {
  const group = useRef<Group>(null)
  useLayoutEffect(() => {
    const object = group.current
    if (!object) return
    members[variant].add(object)
    object.visible = variantAt(0) === variant
    return () => void members[variant].delete(object)
  }, [variant])
  return <group ref={group}>{children}</group>
}
