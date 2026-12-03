import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import {
  Color,
  DepthTexture,
  Mesh,
  MeshNormalMaterial,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
} from 'three'
import { fragment, vertex } from './ink.glsl.ts'
import { PIGMENT } from './pigment.ts'

// Line half-width in CSS pixels; multiplied by the device pixel ratio.
const STROKE = 0.9
// Sky pixels in the normal buffer: facing the camera, so no false normal edges.
const FACING = new Color(0.5, 0.5, 1)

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
export function InkPass() {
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

    gl.setRenderTarget(pass.paint)
    gl.render(scene, camera)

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
    gl.render(scene, camera)
    scene.background = background
    for (const [mesh, material] of painted) mesh.material = material

    gl.setRenderTarget(null)
    gl.render(pass.screen, camera)
  }, 1)

  return null
}
