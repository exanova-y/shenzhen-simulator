import { Box3, DoubleSide, Group, NoBlending, ShaderMaterial, Vector3 } from 'three'
import type { Material, Mesh, MeshStandardMaterial, Object3D, Texture } from 'three'
import type { Flora } from './flora.ts'
import { toon } from './toon.ts'

/**
 * What the ink pass draws in place of a leaf card when it gathers normals:
 * the same cut-out, a camera-facing normal (so cards crossing each other make
 * no creases), and alpha 0 to tell the shader "foliage: ink lightly".
 */
function leafNormals(map: Texture): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { map: { value: map } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; void main() { if (texture2D(map, vUv).a < 0.5) discard; gl_FragColor = vec4(0.5, 0.5, 1.0, 0.0); }`,
    side: DoubleSide,
    blending: NoBlending,
  })
}

/**
 * Turns a downloaded model into a scene-ready plant: repainted in toon
 * materials, standing on the origin, exactly one unit tall, and upright in
 * the street's z-up frame (glTF is y-up).
 */
export function prepare(source: Object3D, { bloom, redLeaves }: Flora): Group {
  const model = source.clone(true)
  const repainted = new Map<Material, Material>()
  model.traverse((node) => {
    const mesh = node as Mesh
    if (!mesh.isMesh) return
    const original = mesh.material as MeshStandardMaterial
    const cutout = original.transparent || original.alphaTest > 0
    if (!repainted.has(original)) {
      const flowers = bloom && /flower/i.test(original.name)
      // Untextured models carry their colour on the material; textured ones in the map.
      const color = flowers ? bloom : original.map ? '#ffffff' : `#${original.color.getHexString()}`
      repainted.set(original, toon(color, original.map, cutout, cutout && redLeaves))
    }
    mesh.material = repainted.get(original)!
    mesh.castShadow = true
    if (cutout && original.map) mesh.userData.inkMaterial = leafNormals(original.map)
  })

  const box = new Box3().setFromObject(model)
  const size = box.getSize(new Vector3())
  const centre = box.getCenter(new Vector3())
  model.position.set(-centre.x, -box.min.y, -centre.z)
  const unit = new Group()
  unit.add(model)
  unit.scale.setScalar(1 / size.y)
  const upright = new Group()
  upright.add(unit)
  upright.rotation.x = Math.PI / 2
  return upright
}
