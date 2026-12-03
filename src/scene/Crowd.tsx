import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import type { Viewer } from '../physics/contact.ts'
import type { Throng } from '../physics/throng.ts'
import { Cutout } from './Cutout.tsx'

// Above this, the viewer is flying or looking down on the map, not walking among people.
const WALKING_EYE = 3 // metres

/**
 * The people walking the mall. One frame loop steps the whole throng, so every
 * pedestrian sees everyone else at the same instant, then places each figure.
 */
export function Crowd({ throng }: { throng: Throng }) {
  const groups = useRef<(Group | null)[]>([])
  const last = useRef<[number, number] | null>(null)

  useFrame(({ camera, clock }, delta) => {
    const dt = Math.min(delta, 0.1)
    // Street axes: x east, y north = −z.
    const here: [number, number] = [camera.position.x, -camera.position.z]
    const before = last.current ?? here
    last.current = here
    const viewer: Viewer | null =
      camera.position.y < WALKING_EYE
        ? { position: here, velocity: [(here[0] - before[0]) / dt, (here[1] - before[1]) / dt] }
        : null
    throng.step(clock.elapsedTime, dt, viewer)

    throng.agents.forEach(({ walker, position, pose }, i) => {
      const group = groups.current[i]
      if (!group) return
      // Cutout characters do not stride: they hop from foot to foot and rock.
      const step = clock.elapsedTime * walker.speed * 5 + walker.start
      group.position.set(position[0], position[1], 0.05 * Math.abs(Math.sin(step)))
      group.rotation.set(0.07 * Math.sin(step), 0, Math.atan2(pose.heading[1], pose.heading[0]))
    })
  })

  return throng.agents.map((agent, i) => (
    <group key={i} ref={(group) => void (groups.current[i] = group)}>
      {/* The agent is updated in place, so this reads the latest bump each frame. */}
      <Cutout look={agent.walker.look} heed={() => agent.heedUntil} />
    </group>
  ))
}
