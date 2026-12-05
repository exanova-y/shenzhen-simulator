import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import type { RefObject } from 'react'
import type { PerspectiveCamera } from 'three'
import { recall, remember, SAVE_EVERY } from '../physics/waypoint.ts'
import type { Extent } from '../street/site.ts'

export const EYE_HEIGHT = 1.7 // metres
// On the lake's east bank level with Jensen's boat, just north of the bench where
// Alexey and Yudhister sit: metres east and south of the site centre. The boat
// idles mid-lake about 10 m west-southwest, so the walker faces it (yaw 1.95, a
// little south of west), with the bench out of the way to the left.
const START = { east: 13.6, south: -3.8, yaw: 1.95 }

/**
 * Sets the walk camera up where the last visit left off (the first time, on the
 * lake shore) and keeps saving where it is. Split out of WalkControls.
 */
export function useResume(extent: Extent, yaw: RefObject<number>, pitch: RefObject<number>): void {
  const get = useThree((state) => state.get)
  useEffect(() => {
    const camera = get().camera as PerspectiveCamera
    const last = recall(extent)
    camera.position.set(last?.east ?? START.east, EYE_HEIGHT, last ? -last.north : START.south)
    yaw.current = last?.yaw ?? START.yaw
    pitch.current = last?.pitch ?? 0
    camera.rotation.order = 'YXZ'
    camera.fov = 70
    camera.near = 0.2
    camera.updateProjectionMatrix()
    const save = () => {
      const { x, z } = get().camera.position
      remember({ east: x, north: -z, yaw: yaw.current, pitch: pitch.current })
    }
    // A reload or closed tab saves the exact spot; the timer covers a crash.
    const timer = setInterval(save, SAVE_EVERY)
    window.addEventListener('pagehide', save)
    return () => {
      clearInterval(timer)
      window.removeEventListener('pagehide', save)
      save()
    }
  }, [get, extent, yaw, pitch])
}
