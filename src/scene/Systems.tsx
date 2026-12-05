import { useFrame } from '@react-three/fiber'
import { useEffect } from 'react'
import { game } from '../gameController.ts'
import type { SceneSystem } from './frameSystems.ts'

/**
 * The scene's one frame loop for everything that draws nothing: hands each
 * frame to the game, which runs the systems in the order listed, each only in
 * its own phases. Mount it after the controls, so the systems see where the
 * camera has just been put. A system taken off the list is disposed of.
 */
export function Systems({ systems }: { systems: readonly SceneSystem[] }) {
  useFrame((state, delta) => game.run(systems, state, delta))
  useEffect(() => () => systems.forEach((system) => system.dispose?.()), [systems])
  return null
}
