import { OrbitControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import type { PerspectiveCamera } from 'three'
import type { Extent } from '../street/site.ts'

/** Mouse orbit from above. Mounting it puts the camera back at the bird's-eye start. */
export function OverviewControls({ extent }: { extent: Extent }) {
  const get = useThree((state) => state.get)

  useEffect(() => {
    const camera = get().camera as PerspectiveCamera
    const reach = Math.max(extent.width, extent.length)
    // Above the south end looking north, like the reference photo.
    camera.position.set(-0.25 * reach, 0.45 * reach, reach)
    camera.fov = 45
    camera.near = 1
    camera.updateProjectionMatrix()
  }, [get, extent])

  return <OrbitControls target={[0, 10, 0]} maxPolarAngle={Math.PI / 2 - 0.02} />
}
