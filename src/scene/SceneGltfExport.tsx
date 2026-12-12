import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'

const ROUTE = '/__scene'

/**
 * Developer builds only: `__exportScene()` in the console sends the scene as it stands to
 * the dev server, which writes blender/scene.glb (scripts/sceneGlb.ts); `pnpm scene:blend`
 * then makes a .blend of it. A console call rather than a button: it is run a few times a
 * year, and the exporter is only downloaded when it is.
 */
export function SceneGltfExport() {
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    const send = async () => {
      const { glb } = await import('./sceneGltf.ts')
      const { file, meshes, triangles } = await glb(scene)
      const response = await fetch(ROUTE, { method: 'POST', body: file })
      return { saved: response.ok, meshes, triangles, megabytes: file.byteLength / 2 ** 20 }
    }
    Object.assign(globalThis, { __exportScene: send })
  }, [scene])
  return null
}
