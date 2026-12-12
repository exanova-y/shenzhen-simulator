import { useLayoutEffect, useMemo, useRef } from 'react'
import { Matrix4, Quaternion, Vector3 } from 'three'
import type { InstancedMesh } from 'three'
import { float, pow, smoothstep, uv, vec4 } from 'three/tsl'
import { MeshBasicNodeMaterial } from 'three/webgpu'
import type { Plant } from '../street/species.ts'
import { FLORA } from './flora.ts'

/**
 * The contact shadow where a trunk meets the ground: a soft dark disc under every tree.
 * Screen-space occlusion (GTAO) cannot draw it: a slim trunk blocks too little of the sky
 * around its foot to darken anything, and the sun's shadow map is too coarse for it. The
 * disc adds no light; it only darkens what is already there, in sun and shade alike.
 */
// Disc radius as a share of the tree's height: the models' trunks flare to about 0.06 of
// it at the foot, so the shade must reach well past that to be seen.
const REACH = 0.2
const DEPTH = 0.55 // darkening at the trunk, 0…1
// Metres above the soil: the paving is drawn above it, pavers at 0.045 and footway
// ribbons at 0.06 (Pavement.tsx), so the disc must clear both.
const LIFT = 0.08

const material = (() => {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false })
  const r = uv().sub(0.5).length().mul(2)
  // Densest at the trunk, gone by the rim: a squared falloff reads as pooled shade.
  // 1 − smoothstep(0, 1, r), not smoothstep(1, 0, r): WGSL leaves reversed edges undefined,
  // and on this GPU they came out 0, so the disc vanished.
  const shade = pow(float(1).sub(smoothstep(0, 1, r)), float(2)).mul(DEPTH)
  m.colorNode = vec4(0, 0, 0, shade)
  // No mrtNode to shield the G-buffer's normals: with one set the disc was not drawn at all.
  return m
})()

export function Umbra({ plants }: { plants: Plant[] }) {
  const trees = useMemo(() => plants.filter((p) => FLORA[p.species].trunk > 0), [plants])
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    if (!mesh.current) return
    const turn = new Quaternion()
    trees.forEach(({ position: [x, y, z], height }, i) => {
      const size = 2 * REACH * height
      mesh.current!.setMatrixAt(
        i,
        new Matrix4().compose(new Vector3(x, y, z + LIFT), turn, new Vector3(size, size, 1)),
      )
    })
    mesh.current.instanceMatrix.needsUpdate = true
  }, [trees])
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, material, trees.length]}
      frustumCulled={false}
      renderOrder={1}
    >
      {/* Street frame is z up, so the plane's own xy face already lies on the ground. */}
      <planeGeometry />
    </instancedMesh>
  )
}
