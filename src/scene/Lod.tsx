import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { ReactNode } from 'react'
import { Vector3 } from 'three'
import type { Group } from 'three'
import { apart, torus } from '../physics/index.ts'

const scratch = new Vector3()

interface NearProps {
  /** metres from the camera beyond which the children are not drawn */
  range: number
  position?: [number, number, number]
  children: ReactNode
}

/** Fine detail that is only drawn close up; hidden things cost no draw calls. */
export function Near({ range, position, children }: NearProps) {
  const group = useRef<Group>(null)
  useFrame(({ camera }) => {
    const detail = group.current
    if (detail) {
      const { x, y, z } = detail.getWorldPosition(scratch).sub(camera.position)
      detail.visible = apart(x, y, z, torus.cell) < range
    }
  })
  return (
    // Marked for the scene's glTF (sceneGltf.ts), which takes fine detail however far it is.
    <group ref={group} position={position} userData={{ near: true }}>
      {children}
    </group>
  )
}
