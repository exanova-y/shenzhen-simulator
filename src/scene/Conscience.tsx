import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { ascents } from '../physics/climb.ts'
import { jolt } from '../physics/jolt.ts'
import { tumbles } from '../physics/tumble.ts'
import type { Throng } from '../physics/throng.ts'
import { ledger } from '../street/conduct.ts'

/**
 * Keeps the walker's points: time earns them back, bumps cost them. A bump is
 * read from what the street already does about one: a walker newly turning to
 * look at the viewer (their heed is reset on first contact) or a scooter
 * knocking into them (the jolt that shakes the view). Climbing a tree costs too,
 * once per climb begun from the ground, and so does falling off one (tumble.ts).
 */
export function Conscience({ throng }: { throng: Throng }) {
  const seen = useRef<{ heeds: number[]; jolt: number; climbs: number; falls: number } | null>(null)

  useFrame((_, delta) => {
    ledger.accrue(Math.min(delta, 0.1))
    const heeds = throng.agents.map((a) => a.heedUntil)
    const last = seen.current
    seen.current = { heeds, jolt: jolt.at, climbs: ascents.count, falls: tumbles.count }
    if (!last) return
    heeds.forEach((until, i) => {
      if (until !== last.heeds[i]) ledger.fine()
    })
    if (jolt.at !== last.jolt) ledger.fine()
    for (let k = last.climbs; k < ascents.count; k++) ledger.climbed()
    for (let k = last.falls; k < tumbles.count; k++) ledger.fell()
  })

  return null
}
