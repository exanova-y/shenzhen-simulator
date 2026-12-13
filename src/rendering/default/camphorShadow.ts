import {
  Box3,
  DepthTexture,
  LessEqualCompare,
  LinearFilter,
  Matrix4,
  Mesh,
  OrthographicCamera,
  RedFormat,
  Scene,
  Vector3,
  WebGLRenderTarget,
  type Material,
  type Texture,
  type WebGLRenderer,
} from 'three'
import { receiver } from './treeReceiver.ts'
import type { Part } from '../../scene/models.ts'
import { SUN_POSITION } from '../../scene/weather.ts'
import type { Plant } from '../../street/species.ts'

import { leafOffset } from './leafOffset.ts'

const SIZE = 1024
const UP = new Vector3(0, 0, 1)

// Undo the street's −90° X rotation and this tree's turn. The camera looks
// down the same shadow-casting light as ink/Weather, in the unit tree frame.
function frame(camera: OrthographicCamera, bounds: Box3, turn: number, cylinder: boolean) {
  const [x, y, z] = cylinder ? [0, 300, 0.01] : SUN_POSITION
  const sun = new Vector3(x, -z, y).applyAxisAngle(UP, -turn).normalize()
  const centre = bounds.getCenter(new Vector3())
  const size = bounds.getSize(new Vector3()).length()
  camera.position.copy(centre).addScaledVector(sun, size)
  camera.lookAt(centre)
  camera.updateMatrixWorld()
  const box = bounds
    .clone()
    .applyMatrix4(camera.matrixWorldInverse)
    .expandByScalar(size * 0.015)
  camera.left = box.min.x
  camera.right = box.max.x
  camera.bottom = box.min.y
  camera.top = box.max.y
  camera.near = -box.max.z
  camera.far = -box.min.z
  camera.updateProjectionMatrix()
  return new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
}

// Flat streets give every turn its own tile. The cylinder's vertical light
// is rotationally symmetric, so every instance can share a full-size tile.
export function camphorShadow(
  parts: (Part & { depth: Material })[],
  plants: Plant[],
  map: Texture,
) {
  const offsets = plants.map((plant) => leafOffset(plant, map))
  const grid = { value: 1 },
    tile = { value: SIZE }
  const scene = new Scene()
  const camera = new OrthographicCamera()
  const depth = new DepthTexture(SIZE, SIZE)
  depth.compareFunction = LessEqualCompare
  depth.minFilter = depth.magFilter = LinearFilter
  const target = new WebGLRenderTarget(SIZE, SIZE, { depthTexture: depth, format: RedFormat })
  const casters = parts.map(({ geometry, matrix, material, depth: source }) => {
    // Capture one species in its unit frame. Three's clone keeps the alpha test
    // and atlas but omits the bark deformation hooks, so preserve those too.
    const caster = source.clone()
    caster.onBeforeCompile = source.onBeforeCompile
    caster.customProgramCacheKey = source.customProgramCacheKey
    caster.colorWrite = false
    const mesh = new Mesh(geometry, caster)
    mesh.matrixAutoUpdate = false
    mesh.matrix.copy(matrix)
    scene.add(mesh)
    const projection = plants.map(() => new Matrix4())
    receiver(material, depth, projection, matrix, offsets, grid, tile)
    return { caster, projection, matrix }
  })
  scene.updateMatrixWorld(true)
  const bounds = new Box3().setFromObject(scene)
  let cached: boolean | undefined
  return {
    update(gl: WebGLRenderer, cylinder: boolean) {
      if (cached === cylinder || !casters.length) return
      grid.value = cylinder ? 1 : Math.ceil(Math.sqrt(plants.length))
      tile.value = grid.value === 1 ? SIZE : 384
      const extent = grid.value * tile.value
      target.setSize(extent, extent)
      target.scissorTest = true
      const previous = gl.getRenderTarget()
      const face = gl.getActiveCubeFace()
      const level = gl.getActiveMipmapLevel()
      try {
        for (let i = 0; i < plants.length; i++) {
          const view = frame(camera, bounds, cylinder ? 0 : plants[i].turn, cylinder)
          offsets[i].update(view)
          for (const part of casters) part.projection[i].multiplyMatrices(view, part.matrix)
          if (cylinder && i > 0) continue
          const side = tile.value
          target.viewport.set(
            (i % grid.value) * side,
            Math.floor(i / grid.value) * side,
            side,
            side,
          )
          target.scissor.copy(target.viewport)
          gl.setRenderTarget(target)
          if (!gl.autoClear || !gl.autoClearDepth) gl.clearDepth()
          gl.render(scene, camera)
        }
        cached = cylinder
      } finally {
        gl.setRenderTarget(previous, face, level)
      }
    },
    dispose() {
      cached = undefined
      target.dispose()
      for (const { caster } of casters) caster.dispose()
    },
  }
}
