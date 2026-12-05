import { useFrame } from '@react-three/fiber'
import { wobble } from '../physics/jolt.ts'

/**
 * Shakes the walker's view for a second after a scooter hits them. Mounted after
 * WalkControls so its frame callback runs second: WalkControls sets the camera's
 * rotation outright each frame, and this adds the wobble on top.
 */
export function Shake() {
  useFrame(({ camera, clock }) => {
    const { roll, pitch } = wobble(clock.elapsedTime)
    camera.rotation.x += pitch
    camera.rotation.z += roll
  })
  return null
}
