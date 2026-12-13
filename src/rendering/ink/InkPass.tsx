import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import {
  Color,
  DepthTexture,
  Matrix4,
  Mesh,
  MeshNormalMaterial,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
} from 'three'
import type { Object3D } from 'three'
import { HORIZON, type Cell } from '../../physics/index.ts'
import { curve, curveAll, flattenAll, setBend } from '../../scene/curvature.ts'
import { present } from '../../scene/variants.ts'
import { variantAt } from '../../street/alternation.ts'
import { tile } from '../../scene/images.ts'
import { refineAll } from '../../scene/refine.ts'
import { fragment, vertex } from './ink.glsl.ts'
import { PIGMENT } from '../../chroma/palette.ts'
import { GROUNDCOVER } from '../../chroma/gamut.ts'
import { frameCost } from '../frameCost.ts'
import { OPTICS } from '../regime.ts'

// Line half-width in CSS pixels; multiplied by the device pixel ratio.
const STROKE = 0.9
// Sky pixels in the normal buffer: facing the camera, so no false normal edges.
const FACING = new Color(0.5, 0.5, 1)

function createPass() {
  const paint = new WebGLRenderTarget(1, 1, { depthTexture: new DepthTexture(1, 1) })
  const normals = new WebGLRenderTarget(1, 1)
  // The sky by itself, for distant things to fade into. It gets a scene of its
  // own, holding a twin of the dome, so drawing it costs one call.
  // Ink adds one grove batch. Depth sorts its overlapping crowns in this pass only.
  const sky = new WebGLRenderTarget(1, 1, { depthBuffer: OPTICS === 'ink' })
  const heavens = new Scene()
  const material = new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    depthTest: false,
    uniforms: {
      tColor: { value: paint.texture },
      tDepth: { value: paint.depthTexture },
      tNormal: { value: normals.texture },
      resolution: { value: new Vector2(1, 1) },
      stroke: { value: STROKE },
      ink: { value: new Color(PIGMENT.ink) },
      inverseProjection: { value: new Matrix4() },
      tSky: { value: sky.texture },
      hazeRange: { value: new Vector2(0, 0) },
      aura: { value: new Color(GROUNDCOVER.aura) },
    },
  })
  const quad = new Mesh(new PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
  const screen = new Scene()
  screen.add(quad)
  return {
    paint,
    normals,
    sky,
    heavens,
    material,
    screen,
    normalMaterial: new MeshNormalMaterial(),
  }
}

/**
 * Replaces the default render with three steps: paint the scene, paint its
 * normals, then composite both through the ink shader. Tracing in screen space
 * outlines everything at once, including instanced foliage, with no per-mesh
 * outline geometry.
 */
interface InkPassProps {
  /** the repeating cell when the street is a torus: draw its neighbouring copies and fade with distance */
  cell: Cell | null
}

export function InkPass({ cell }: InkPassProps) {
  const created = useRef<ReturnType<typeof createPass>>(null)
  const bent = useRef(false)

  // A positive priority tells react-three-fiber this callback owns rendering.
  useFrame(({ gl, scene, camera, size, viewport }, delta) => {
    const pass = (created.current ??= createPass())
    const began = performance.now()
    // Counted over the whole frame, not per render.
    gl.info.autoReset = false
    gl.info.reset()
    const width = Math.round(size.width * viewport.dpr)
    const height = Math.round(size.height * viewport.dpr)
    if (pass.paint.width !== width || pass.paint.height !== height) {
      pass.paint.setSize(width, height)
      pass.normals.setSize(width, height)
      pass.sky.setSize(width, height)
      pass.material.uniforms.resolution.value.set(width, height)
      pass.material.uniforms.stroke.value = STROKE * viewport.dpr
    }

    const { uniforms } = pass.material
    uniforms.inverseProjection.value.copy(camera.projectionMatrixInverse)
    uniforms.hazeRange.value.set(cell ? HORIZON.near : 0, cell ? HORIZON.far : 0)

    // On a torus the world is drawn bent round it; materials learn to bend the first time.
    if (cell) {
      refineAll(scene)
      curveAll(scene)
      curve(pass.normalMaterial)
    } else if (bent.current) flattenAll(scene)
    bent.current = !!cell
    setBend(cell, HORIZON.far)

    // The sky dome's shader is the costliest per pixel on screen (endcap, hinterland, stars), so
    // on the torus it runs once: into its own target, which the haze reads and the paint pass
    // copies in as a flat background instead of shading the dome a second time.
    const domes: Object3D[] = []
    const ground = scene.background
    if (cell) {
      if (!pass.heavens.children.length) {
        scene.traverse((node) => {
          if (node.userData.backdrop) pass.heavens.add(node.clone())
        })
      }
      for (const twin of pass.heavens.children) twin.position.copy(camera.position)
      gl.setRenderTarget(pass.sky)
      gl.render(pass.heavens, camera)
      scene.traverseVisible((node) => void (node.userData.backdrop && domes.push(node)))
      for (const dome of domes) dome.visible = false
      scene.background = pass.sky.texture
    }

    gl.setRenderTarget(pass.paint)
    const torus = cell && tile(gl, scene, camera, cell, HORIZON.far)
    // Off the torus only the walker's own street is drawn (tile() picks one per copy).
    if (!torus) present(variantAt(0))
    const draw = () => (torus ? torus.draw() : gl.render(scene, camera))
    draw()

    // Swapped mesh by mesh rather than with scene.overrideMaterial, because
    // leaf cards need their own cut-out version (see models.ts).
    const painted: [Mesh, Mesh['material']][] = []
    // A hairline (girth.ts) is already the line it stands for; traced too, its one pixel gives
    // the edge test a broken trail, the dashes it replaced. It is left out of the normals.
    const strokes: Object3D[] = []
    scene.traverse((node) => {
      if (node.userData.hairline && node.visible) {
        strokes.push(node)
        node.visible = false
      }
      const mesh = node as Mesh
      if (!mesh.isMesh) return
      painted.push([mesh, mesh.material])
      mesh.material = mesh.userData.inkMaterial ?? pass.normalMaterial
    })
    const background = scene.background
    scene.background = FACING
    gl.setRenderTarget(pass.normals)
    draw()
    torus?.done()
    scene.background = background
    for (const [mesh, material] of painted) mesh.material = material
    for (const node of strokes) node.visible = true

    for (const dome of domes) dome.visible = true
    scene.background = ground

    gl.setRenderTarget(null)
    gl.render(pass.screen, camera)

    frameCost.interval += (delta * 1000 - frameCost.interval) * 0.1
    frameCost.submit += (performance.now() - began - frameCost.submit) * 0.1
    frameCost.calls = gl.info.render.calls
    frameCost.triangles = gl.info.render.triangles
    frameCost.views = torus ? torus.views : 1
  }, 1)

  return null
}
