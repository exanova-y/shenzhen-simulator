import { Box3, DoubleSide, Matrix4, NoBlending, ShaderMaterial, Vector3 } from 'three'
import type { BufferGeometry, Material, Mesh, MeshStandardMaterial, Object3D, Texture } from 'three'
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
    // A hand-written shader must place instanced copies itself.
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; vec4 p = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        p = instanceMatrix * p;
      #endif
      gl_Position = projectionMatrix * modelViewMatrix * p; }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; void main() { if (texture2D(map, vUv).a < 0.5) discard; gl_FragColor = vec4(0.5, 0.5, 1.0, 0.0); }`,
    side: DoubleSide,
    blending: NoBlending,
  })
}

/** One mesh of a model, ready to be instanced. */
export interface Part {
  geometry: BufferGeometry
  material: Material
  /** stands in for `material` in the ink pass's normal buffer */
  ink?: ShaderMaterial
  /** takes the geometry into the unit frame: on the origin, 1 tall, z up */
  matrix: Matrix4
}

/**
 * Turns a downloaded model into scene-ready parts: repainted in toon
 * materials, standing on the origin, exactly one unit tall, and upright in
 * the street's z-up frame (glTF is y-up). The model's own geometry is used
 * as is, so every plant of a species shares one copy of it.
 */
export function prepare(source: Object3D, { bloom, redLeaves }: Flora): Part[] {
  source.updateMatrixWorld(true)
  const box = new Box3().setFromObject(source)
  const size = box.getSize(new Vector3())
  const centre = box.getCenter(new Vector3())
  const unit = new Matrix4()
    .makeRotationX(Math.PI / 2)
    .multiply(new Matrix4().makeScale(1 / size.y, 1 / size.y, 1 / size.y))
    .multiply(new Matrix4().makeTranslation(-centre.x, -box.min.y, -centre.z))

  const repainted = new Map<Material, Material>()
  const parts: Part[] = []
  source.traverse((node) => {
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
    parts.push({
      geometry: mesh.geometry,
      material: repainted.get(original)!,
      ink: cutout && original.map ? leafNormals(original.map) : undefined,
      matrix: unit.clone().multiply(mesh.matrixWorld),
    })
  })
  return parts
}
