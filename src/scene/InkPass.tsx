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
import { HORIZON } from '../physics/horizon.ts'
import type { Cell } from '../physics/torus.ts'
import { curve, curveAll, flattenAll, setBend } from './curvature.ts'
import { tile } from './images.ts'
import { refineAll } from './refine.ts'
import { fragment, vertex } from './ink.glsl.ts'
import { PIGMENT } from './pigment.ts'
import { workload } from './workload.ts'

// Line half-width in CSS pixels; multiplied by the device pixel ratio.
const STROKE = 0.9
// Sky pixels in the normal buffer: facing the camera, so no false normal edges.
const FACING = new Color(0.5, 0.5, 1)

function createPass() {
  const paint = new WebGLRenderTarget(1, 1, { depthTexture: new DepthTexture(1, 1) })
  const normals = new WebGLRenderTarget(1, 1)
  // The sky by itself, for distant things to fade into. It gets a scene of its
  // own, holding a twin of the dome, so drawing it costs one call.
  const sky = new WebGLRenderTarget(1, 1, { depthBuffer: false })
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

    gl.setRenderTarget(pass.paint)
    const torus = cell && tile(gl, scene, camera, cell, HORIZON.far)
    const draw = () => (torus ? torus.draw() : gl.render(scene, camera))
    draw()

    // Swapped mesh by mesh rather than with scene.overrideMaterial, because
    // leaf cards need their own cut-out version (see models.ts).
    const painted: [Mesh, Mesh['material']][] = []
    scene.traverse((node) => {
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

    if (torus) {
      if (!pass.heavens.children.length) {
        scene.traverse((node) => {
          if (node.userData.backdrop) pass.heavens.add(node.clone())
        })
      }
      for (const twin of pass.heavens.children) twin.position.copy(camera.position)
      gl.setRenderTarget(pass.sky)
      gl.render(pass.heavens, camera)
    }

    gl.setRenderTarget(null)
    gl.render(pass.screen, camera)

    workload.interval += (delta * 1000 - workload.interval) * 0.1
    workload.submit += (performance.now() - began - workload.submit) * 0.1
    workload.calls = gl.info.render.calls
    workload.triangles = gl.info.render.triangles
    workload.views = torus ? torus.views : 1
  }, 1)

  return null
}
