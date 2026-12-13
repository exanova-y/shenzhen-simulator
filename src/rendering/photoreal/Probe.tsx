import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { Raycaster, Vector2 } from 'three'
import type { Material, Mesh, Object3D } from 'three'
import { isLinked, show, useLinked } from '../opticsLink.ts'
import { probe, useProbe } from '../probe.ts'
import { graphOf } from '../shaderGraph.ts'

const shown = (object: Object3D | null): boolean =>
  !object || (object.visible && shown(object.parent))

/** The nearest name up the tree, since most meshes are anonymous parts of a named thing. */
const named = (object: Object3D | null): string =>
  !object ? 'mesh' : object.name || named(object.parent)

/**
 * While the shader-graph panel or the pipeline page is open, a click on the scene picks the surface
 * under the pointer and hands its material to whichever is showing it. One ray against the
 * whole scene per click: slow for a frame loop, unnoticeable for a click.
 */
export function Probe() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const panel = useProbe().open
  const linked = useLinked()
  const open = panel || linked
  useEffect(() => {
    if (!open) return
    const canvas = gl.domElement
    const ray = new Raycaster()
    const pick = (event: MouseEvent) => {
      const box = canvas.getBoundingClientRect()
      const at = new Vector2(
        ((event.clientX - box.left) / box.width) * 2 - 1,
        1 - ((event.clientY - box.top) / box.height) * 2,
      )
      ray.setFromCamera(at, camera)
      for (const hit of ray.intersectObjects(scene.children, true)) {
        const mesh = hit.object as Mesh
        const material = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as
          Material | undefined
        // Glows and other see-through shells are light, not a surface; look past them.
        if (!material?.visible || !material.depthWrite || !shown(mesh)) continue
        const label = `${named(mesh)} · ${material.constructor.name}`
        if (isLinked()) show({ id: material.uuid, label, graph: graphOf(material) })
        else probe.pick({ label, material })
        return
      }
    }
    canvas.addEventListener('click', pick)
    return () => canvas.removeEventListener('click', pick)
  }, [open, gl, scene, camera])
  return null
}
