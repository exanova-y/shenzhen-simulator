import { useFrame } from '@react-three/fiber'
import { useEffect } from 'react'
import { instruments } from '../physics/flight.ts'

/** Reports where the walker is each frame, for the debug readout; draws nothing. */
export function Fix() {
  useFrame(({ camera }) => {
    // three.js north is −z.
    const { x, y, z } = camera.position
    instruments.fix = { east: x, north: -z, up: y }
  })
  useEffect(
    () => () => {
      instruments.fix = null
    },
    [],
  )
  return null
}
