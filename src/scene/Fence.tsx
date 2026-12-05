import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { apart } from '../physics/torus.ts'
import { custody, REACH } from '../street/custody.ts'
import { entrances } from '../street/entrances.ts'
import { frontage } from '../street/frontage.ts'
import { lease } from '../street/tenancy.ts'
import type { Street } from '../street/types.ts'
import { topology } from './topology.ts'

// Above this the viewer is flying or riding a zipline, not standing at a counter.
const WALKING_EYE = 3 // metres

/**
 * Every storefront as a buyer of stolen goods: tells custody each frame whether
 * the walker stands within reach of a shop window. Building entrances are not
 * shops, so they are left out, as Shops.tsx draws them. Draws nothing.
 */
export function Fence({ street }: { street: Street }) {
  const counters = useMemo(() => {
    const bays = frontage(street)
    const doors = entrances(bays, lease(bays))
    return bays.filter((_, i) => !doors.has(i))
  }, [street])

  useFrame(({ camera }) => {
    if (camera.position.y > WALKING_EYE) return custody.shop(false)
    // Street axes: x east, y north = three.js −z.
    const [x, y] = [camera.position.x, -camera.position.z]
    const near = counters.some(({ center, along, width }) => {
      // The nearest point of the shop window, not its middle: bays are 8 m wide.
      const t = Math.max(
        -width / 2,
        Math.min(width / 2, (x - center[0]) * along[0] + (y - center[1]) * along[1]),
      )
      const dx = center[0] + along[0] * t - x
      const dy = center[1] + along[1] * t - y
      return apart(dx, 0, -dy, topology.cell) < REACH
    })
    custody.shop(near)
  })

  return null
}
