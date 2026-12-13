import { Box3, Frustum, Matrix4, Vector2, Vector3 } from 'three'
import type { Camera, Scene, WebGLRenderer } from 'three'
import { corners, HORIZON, images, steps, type Cell } from '../physics/index.ts'
import { variantAt } from '../street/alternation.ts'
import { castShadows, drawnAt, inView, show, survey } from './cull.ts'
import { focal } from './girth.ts'
import { present } from './variants.ts'

// Taller than the tallest tower, so a copy whose only visible part is a roof is still drawn.
const CEILING = 400
// Points per side at which the cell is sampled to find where its bent copy lies.
const SAMPLES = 7
const far = new Vector3()
const drawn = new Box3()
const point = new Vector3()
const frustum = new Frustum()
const viewProjection = new Matrix4()
const buffer = new Vector2()
const toWorld = ([x, y]: [number, number]) => new Vector3(x, 0, -y)

/**
 * A box round the cell as it is drawn from `eye`: bent round the torus, which
 * lifts a distant copy up and towards the viewer. The flat cell's box would
 * say a copy is off screen when its bent shape reaches into view.
 */
function bentBox([a, b, c, d]: Vector3[], eye: Vector3, axis: number[]): Box3 {
  drawn.makeEmpty()
  for (let i = 0; i < SAMPLES; i++) {
    for (let j = 0; j < SAMPLES; j++) {
      // Bilinear between the corners, which run round the cell.
      const [u, v] = [i / (SAMPLES - 1), j / (SAMPLES - 1)]
      point.copy(a).lerp(b, u).lerp(far.copy(d).lerp(c, u), v)
      for (const height of [-1, CEILING]) {
        point.y = height
        drawn.expandByPoint(drawnAt(far, point, eye, axis))
      }
    }
  }
  // The surface bulges a little between samples.
  return drawn.expandByScalar(5)
}

/** One frame of the torus street: `draw` renders it into the current target. */
export interface Tiling {
  /** renders of the scene each `draw` makes: the cell and its copies in reach */
  views: number
  draw(): void
  /** puts back what the frame changed */
  done(): void
}

/**
 * Plans a frame of the scene and its neighbouring copies (HORIZON.rows each way along, HORIZON.columns across). A copy one
 * cell east is the scene seen from a camera one cell west, so no geometry is
 * duplicated: the camera moves and the same meshes are drawn again, depth-
 * tested against what is already there. Every render shows only the cell (the
 * materials cut at its edges, see curvature.ts), so the copies meet edge to
 * edge at the seams.
 *
 * Nothing further than `reach` metres is drawn: copies of the cell wholly
 * beyond it or out of view are skipped, and within each render so is every
 * mesh beyond it or out of view (cull.ts). What to skip is settled here, once,
 * and holds for every `draw` of the frame. The sky is drawn once, by the first
 * render, and the sun's shadow map once, before any of them, since every copy
 * is the same geometry under the same sun.
 */
export function tile(
  gl: WebGLRenderer,
  scene: Scene,
  camera: Camera,
  cell: Cell,
  reach: number,
): Tiling {
  // One pass over the scene's matrices serves every render of the frame.
  const { matrixWorldAutoUpdate } = scene
  // Both streets on show while stock is taken, so either can be drawn in any copy.
  present('both')
  scene.updateMatrixWorld()
  scene.matrixWorldAutoUpdate = false
  const census = survey(scene)
  const { autoUpdate } = gl.shadowMap
  gl.shadowMap.autoUpdate = false
  castShadows(gl, scene, census)

  // Street x east / y north is world x / −z.
  const ring = corners(cell).map(toWorld)
  const axis = [Math.cos(cell.angle), -Math.sin(cell.angle)]
  const stood = camera.position.clone()
  const stand = (eye: Vector3) => {
    camera.position.copy(eye)
    camera.updateMatrixWorld()
  }
  const pixels = focal(camera, gl.getDrawingBufferSize(buffer).y)
  const views: { eye: Vector3; shown: Uint8Array; ahead: number }[] = []
  const counted = steps(HORIZON.rows, HORIZON.columns)
  images(cell, HORIZON.rows, HORIZON.columns).forEach(([east, north], i) => {
    const eye = new Vector3(stood.x - east, stood.y, stood.z + north)
    stand(eye)
    viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(viewProjection)
    if (i > 0) {
      const box = bentBox(ring, eye, axis)
      if (box.distanceToPoint(eye) > reach || !frustum.intersectsBox(box)) return
    }
    const shown = inView(census, eye, frustum, axis, reach, pixels)
    views.push({ eye, shown, ahead: counted[i][1] })
  })
  stand(stood)

  return {
    views: views.length,
    draw() {
      const { autoClear } = gl
      // A colour background makes three.js clear the target on every render,
      // even with autoClear off, which would wipe the copies drawn before (the
      // normal pass uses one). The first render lays it down.
      const { background } = scene
      let first = true
      const render = ({ eye, shown, ahead }: (typeof views)[number], phase: 'opaque' | 'glass') => {
        stand(eye)
        show(census, shown, phase)
        present(variantAt(ahead))
        gl.render(scene, camera)
        if (!first) return
        first = false
        gl.autoClear = false
        scene.background = null
        for (const node of census.backdrops) node.visible = false
      }
      // Glass writes depth (vitreous.ts), so glass drawn with its own copy would hide the copies
      // drawn after it and show the sky through itself instead of the street beyond. Every
      // copy's opaque paint goes first; then the glass, farthest copy first, so it blends in order.
      for (const view of views) render(view, 'opaque')
      const away = (view: (typeof views)[number]) => view.eye.distanceToSquared(stood)
      for (const view of [...views].sort((a, b) => away(b) - away(a))) render(view, 'glass')
      stand(stood)
      present(variantAt(0))
      for (const node of census.backdrops) node.visible = true
      scene.background = background
      gl.autoClear = autoClear
    },
    done() {
      show(census)
      scene.matrixWorldAutoUpdate = matrixWorldAutoUpdate
      gl.shadowMap.autoUpdate = autoUpdate
    },
  }
}
