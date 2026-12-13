import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import { junctions, length, pointAt, sail, type Voyage } from '../../physics/cruise.ts'
import type { Cell } from '../../physics/torus.ts'
import { channels } from '../../street/channels.ts'
import { seeded } from '../../street/polygon.ts'
import type { Point } from '../../street/types.ts'
import { VendorSampan } from './VendorSampan.tsx'

const FLEET = 3
const SPEED = [0.9, 1.6] // m/s: a sculled sampan, slower than a walk

/**
 * The hawkers' sampans under way, laden with components as Jensen's boat is with GPUs:
 * drones, oscilloscopes, lithography steppers, spools and boards (VendorSampan.tsx). They
 * sail the waterways (physics/cruise.ts over street/channels.ts), turning into the side
 * channels when they come to them; each still rides its own swell.
 */
export function RoamingSampans({ cell, sides }: { cell: Cell; sides?: Point[][] }) {
  const net = useMemo(() => {
    const all = channels(cell, sides)
    return { channels: all, links: junctions(all) }
  }, [cell, sides])
  const voyages = useMemo(() => {
    const main = net.channels[0]
    const total = length(main)
    return Array.from({ length: FLEET }, (_, i): Voyage => {
      const random = seeded(4051 + i * 31)
      const s = (total * (i + random() * 0.5)) / FLEET
      const dir = i % 2 === 0 ? 1 : -1
      const { tangent } = pointAt(main, s)
      return {
        channel: 0,
        s,
        dir,
        speed: SPEED[0] + random() * (SPEED[1] - SPEED[0]),
        heading: dir > 0 ? tangent : tangent + Math.PI,
        joined: null,
        random,
      }
    })
  }, [net])
  const boats = useRef<(Group | null)[]>([])

  useFrame((_, delta) => {
    // Capped like the walker's step, so a stalled tab does not carry a boat off its course.
    const dt = Math.min(delta, 0.1)
    voyages.forEach((voyage, i) => {
      const at = sail(voyage, net.channels, net.links, dt)
      boats.current[i]?.position.set(at[0], at[1], 0)
      boats.current[i]?.rotation.set(0, 0, voyage.heading)
    })
  })

  return voyages.map((_, i) => (
    <group key={i} ref={(boat) => void (boats.current[i] = boat)}>
      <VendorSampan center={[0, 0]} angle={0} />
    </group>
  ))
}
