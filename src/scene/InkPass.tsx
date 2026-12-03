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
import type { Period } from '../physics/torus.ts'
import { haze } from './haze.ts'
import { drawImages } from './images.ts'
import { fragment, vertex } from './ink.glsl.ts'
import { PIGMENT } from './pigment.ts'

// Line half-width in CSS pixels; multiplied by the device pixel ratio.
const STROKE = 0.9
// Sky pixels in the normal buffer: facing the camera, so no false normal edges.
const FACING = new Color(0.5, 0.5, 1)
// On a torus, where distant things fade into the horizon haze, metres. Every
// copy within the far end is drawn: the nearest slab edge outside the 3 × 3
// block of copies is at least one slab (500 m) away.
const HAZE = { near: 120, far: 470 }

function createPass() {
  const paint = new WebGLRenderTarget(1, 1, { depthTexture: new DepthTexture(1, 1) })
  const normals = new WebGLRenderTarget(1, 1)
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
      haze: { value: haze },
      hazeRange: { value: new Vector2(0, 0) },
    },
  })
  const quad = new Mesh(new PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
  const screen = new Scene()
  screen.add(quad)
  return { paint, normals, material, screen, normalMaterial: new MeshNormalMaterial() }
}

/**
 * Replaces the default render with three steps: paint the scene, paint its
 * normals, then composite both through the ink shader. Tracing in screen space
 * outlines everything at once, including instanced foliage, with no per-mesh
 * outline geometry.
 */
interface InkPassProps {
  /** the slab's period when the street is a torus: draw its neighbouring copies and fade with distance */
  period: Period | null
}

export function InkPass({ period }: InkPassProps) {
  const created = useRef<ReturnType<typeof createPass>>(null)

  // A positive priority tells react-three-fiber this callback owns rendering.
  useFrame(({ gl, scene, camera, size, viewport }) => {
    const pass = (created.current ??= createPass())
    const width = Math.round(size.width * viewport.dpr)
    const height = Math.round(size.height * viewport.dpr)
    if (pass.paint.width !== width || pass.paint.height !== height) {
      pass.paint.setSize(width, height)
      pass.normals.setSize(width, height)
      pass.material.uniforms.resolution.value.set(width, height)
      pass.material.uniforms.stroke.value = STROKE * viewport.dpr
    }

    const { uniforms } = pass.material
    uniforms.inverseProjection.value.copy(camera.projectionMatrixInverse)
    uniforms.hazeRange.value.set(period ? HAZE.near : 0, period ? HAZE.far : 0)

    gl.setRenderTarget(pass.paint)
    drawImages(gl, scene, camera, period, HAZE.far)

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
    drawImages(gl, scene, camera, period, HAZE.far)
    scene.background = background
    for (const [mesh, material] of painted) mesh.material = material

    gl.setRenderTarget(null)
    gl.render(pass.screen, camera)
  }, 1)

  return null
}
