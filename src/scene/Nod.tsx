import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { Vector3 } from 'three'
import type { Group } from 'three'

// Figure metres. The head tips about the neck, not its own centre.
const NECK = 0.8
const NEAR = 9 // metres; coming closer than this is an approach
const GONE = 12 // metres; further than this, the next approach is greeted afresh
const DIP = 0.32 // rad; how far the chin drops
const BEAT = 0.55 // seconds for one dip and return
const BEATS = 2

/**
 * A head that nods when the viewer comes near: two dips of the chin, once per
 * approach. Walking away past GONE and coming back earns another. The gap
 * between NEAR and GONE keeps someone hovering at the edge from setting it
 * off over and over.
 */
export function Nod({ children }: { children: ReactNode }) {
  const head = useRef<Group>(null)
  const seen = useMemo(() => new Vector3(), [])
  // Greeted: already nodded at this approach. Since: when the nod began.
  const state = useRef({ greeted: false, since: -Infinity })

  useFrame(({ camera, clock }) => {
    const pivot = head.current
    if (!pivot) return
    const distance = pivot.getWorldPosition(seen).distanceTo(camera.position)
    const s = state.current
    if (distance < NEAR && !s.greeted) {
      s.greeted = true
      s.since = clock.elapsedTime
    } else if (distance > GONE) s.greeted = false
    const t = clock.elapsedTime - s.since
    // sin² rises and falls smoothly, so each dip starts and ends at rest.
    // A positive turn about y tips the face down.
    pivot.rotation.y = t < BEAT * BEATS ? DIP * Math.sin((Math.PI * t) / BEAT) ** 2 : 0
  })

  return (
    <group position-z={NECK}>
      <group ref={head}>
        <group position-z={-NECK}>{children}</group>
      </group>
    </group>
  )
}
