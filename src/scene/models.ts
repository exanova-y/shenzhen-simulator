import { Box3, DoubleSide, Matrix4, MeshBasicMaterial, NoBlending, Vector3 } from 'three'
import type { BufferGeometry, Material, Mesh, MeshStandardMaterial, Object3D, Texture } from 'three'
import type { Flora } from './flora.ts'
import { toon } from '../rendering/southPark.ts'
import { foliage } from '../rendering/photoreal/foliage.ts'
import { V2 } from '../rendering/regime.ts'
import { CHROMA } from '../chroma/gamut.ts'

/**
 * What the ink pass draws in place of a leaf card when it gathers normals:
 * the same cut-out, a camera-facing normal (so cards crossing each other make
 * no creases), and alpha 0 to tell the shader "foliage: ink lightly". Built on
 * a stock material rather than a hand-written shader, so it is instanced and
 * bent round the torus (curvature.ts) exactly as the painted leaves are.
 */
/**
 * The same flag for a solid part of a plant (trunk, bark, a far-off ball crown): drawn into the
 * normal buffer as foliage, so the whole plant goes without ink lines, not only its leaves.
 */
export function unlinedMaterial(): Material {
  const unlined = new MeshBasicMaterial({ blending: NoBlending, toneMapped: false })
  unlined.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      'gl_FragColor = vec4(0.5, 0.5, 1.0, 0.0);',
    )
  }
  unlined.customProgramCacheKey = () => 'unlined'
  return unlined
}
export const unlined = unlinedMaterial()

export function leafNormals(map: Texture): Material {
  const material = new MeshBasicMaterial({
    map,
    alphaTest: 0.5,
    side: DoubleSide,
    // Alpha is a flag here, not transparency: it must reach the buffer as written.
    blending: NoBlending,
    toneMapped: false,
  })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      'gl_FragColor = vec4(0.5, 0.5, 1.0, 0.0);',
    )
  }
  material.customProgramCacheKey = () => 'leaf-normals'
  return material
}

/** One mesh of a model, ready to be instanced. */
export interface Part {
  sourceName?: string
  geometry: BufferGeometry
  material: Material
  /** stands in for `material` in the ink pass's normal buffer */
  ink?: Material
  /** Keep displaced silhouettes and leaf cutouts in the shadow pass. */
  depth?: Material
  /** takes the geometry into the unit frame: on the origin, 1 tall, z up */
  matrix: Matrix4
}

/**
 * Turns a downloaded model into scene-ready parts: repainted in toon
 * materials, standing on the origin, exactly one unit tall, and upright in
 * the street's z-up frame (glTF is y-up). The model's own geometry is used
 * as is, so every plant of a species shares one copy of it.
 */
export function prepare(source: Object3D, { bloom, redLeaves, leaf, bark }: Flora): Part[] {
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
      const color = flowers
        ? bloom
        : original.map
          ? CHROMA.models.mapped
          : `#${original.color.getHexString()}`
      repainted.set(
        original,
        V2
          ? foliage(original, cutout, flowers ? bloom : undefined, cutout && redLeaves, leaf, bark)
          : toon(color, original.map, cutout, cutout && redLeaves),
      )
    }
    parts.push({
      sourceName: original.name,
      geometry: mesh.geometry,
      material: repainted.get(original)!,
      ink: cutout && original.map && !V2 ? leafNormals(original.map) : undefined,
      matrix: unit.clone().multiply(mesh.matrixWorld),
    })
  })
  return parts
}
