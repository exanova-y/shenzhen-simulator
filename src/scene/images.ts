import { Box3, Frustum, Matrix4, Vector3 } from 'three'
import type { Camera, Object3D, Scene, WebGLRenderer } from 'three'
import { images } from '../physics/torus.ts'
import type { Period } from '../physics/torus.ts'

// Taller than the tallest tower, so a copy whose only visible part is a roof is still drawn.
const CEILING = 400
const home = new Vector3()
const cell = new Box3()
const frustum = new Frustum()
const viewProjection = new Matrix4()

/**
 * Renders the scene, then, on a torus, its eight neighbouring copies into the
 * same target. A copy one slab east is the scene seen from a camera one slab
 * west, so no geometry is duplicated: the camera moves and the same meshes are
 * drawn again, depth-tested against what is already there. Copies wholly out
 * of view or beyond `reach` are skipped. The sky is drawn once, by the first
 * render, and the sun's shadow map is reused, since every copy is the same
 * geometry under the same sun.
 */
export function drawImages(
  gl: WebGLRenderer,
  scene: Scene,
  camera: Camera,
  period: Period | null,
  reach: number,
) {
  gl.render(scene, camera)
  if (!period) return

  const [width, length] = period
  cell.min.set(-width / 2, -1, -length / 2)
  cell.max.set(width / 2, CEILING, length / 2)
  const backdrops: Object3D[] = []
  scene.traverse((node) => {
    if (node.userData.backdrop && node.visible) backdrops.push(node)
  })
  const { autoClear } = gl
  const { autoUpdate } = gl.shadowMap
  home.copy(camera.position)
  gl.autoClear = false
  gl.shadowMap.autoUpdate = false
  for (const node of backdrops) node.visible = false

  for (const [east, north] of images(period).slice(1)) {
    // Street north is three.js −z.
    camera.position.set(home.x - east, home.y, home.z + north)
    camera.updateMatrixWorld()
    viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(viewProjection)
    if (cell.distanceToPoint(camera.position) > reach || !frustum.intersectsBox(cell)) continue
    gl.render(scene, camera)
  }

  camera.position.copy(home)
  camera.updateMatrixWorld()
  for (const node of backdrops) node.visible = true
  gl.autoClear = autoClear
  gl.shadowMap.autoUpdate = autoUpdate
}
