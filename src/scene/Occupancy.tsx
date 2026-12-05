import { useFrame } from '@react-three/fiber'
import { useEffect } from 'react'
import { ambience } from '../acoustics/ambience.ts'
import { within } from '../physics/enclosure.ts'
import type { Shack } from '../street/shacks.ts'
import { EYE_HEIGHT } from './resume.ts'

/**
 * Occupancy sensor: reports each frame whether the walker's feet are inside a
 * shack, so the Soundscape can ring the steps off its tin. Kept out of
 * WalkControls, which moves the walker and need not know what rooms exist.
 */
export function Occupancy({ shacks }: { shacks: Shack[] }) {
  useEffect(
    () => () => {
      ambience.enclosed = false
    },
    [],
  )
  useFrame(({ camera }) => {
    // Three.js has north at −z and up at +y; the street is x east, y north, z up.
    const feet = camera.position.y - EYE_HEIGHT
    ambience.enclosed = within(shacks, [camera.position.x, -camera.position.z], feet) !== null
  })
  return null
}
