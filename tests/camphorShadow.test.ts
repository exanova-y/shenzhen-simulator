import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  BoxGeometry,
  LessEqualCompare,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshDepthMaterial,
  MeshPhongMaterial,
  ShaderLib,
  Texture,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type OrthographicCamera,
  type Scene,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from 'three'
import { camphorShadow } from '../src/rendering/default/camphorShadow.ts'
import { leafOffset } from '../src/rendering/default/leafOffset.ts'
import { SUN_POSITION } from '../src/scene/weather.ts'
import type { Plant } from '../src/street/species.ts'

const plant: Plant = { species: 'camphor', height: 11, position: [20, 35, 0], turn: 0.8 }

function fixture() {
  const parts = [0.18, 0.7].map((z, i) => ({
    geometry: new BoxGeometry(0.2, 0.3, 0.4),
    matrix: new Matrix4().makeTranslation(i * 0.15, 0, z),
    material: new MeshPhongMaterial(),
    depth: new MeshDepthMaterial(i ? { map: new Texture(), alphaTest: 0.5 } : {}),
  }))
  const offsets = new Texture()
  const shadow = camphorShadow(parts, [plant], offsets)
  const original = new WebGLRenderTarget()
  let active = original
  const renders: Vector3[] = []
  let disposed = false
  const gl = {
    autoClear: true,
    autoClearDepth: true,
    getRenderTarget: () => active,
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    setRenderTarget: (next: WebGLRenderTarget) => {
      active = next
    },
    render(scene: Scene, camera: OrthographicCamera) {
      assert.notEqual(active, original)
      active.addEventListener('dispose', () => {
        disposed = true
      })
      renders.push(camera.getWorldDirection(new Vector3()))
      assert.equal(scene.children.length, parts.length)
      for (const [i, part] of parts.entries()) {
        const caster = scene.children[i] as Mesh<BoxGeometry, MeshDepthMaterial>
        assert.equal(caster.geometry, part.geometry)
        assert.notEqual(caster.material, part.depth)
        assert.equal(caster.material.alphaTest, part.depth.alphaTest)
        assert.equal(caster.material.map, part.depth.map)
        assert.ok(caster.matrixWorld.equals(part.matrix))
        const chunks = i ? ShaderLib.phong : ShaderLib.standard
        const shader = { ...chunks, uniforms: {} } as WebGLProgramParametersWithUniforms
        part.material.onBeforeCompile(shader, gl)
        assert.match(shader.vertexShader, /treeProjection \* vec4\(transformed/)
        assert.match(shader.fragmentShader, /directDiffuse \*= directVisibility/)
        assert.match(shader.fragmentShader, /directSpecular \*= glossVisibility/)
        assert.match(shader.fragmentShader, /#ifdef PHONG[^]*glossVisibility = sunVisible;/)
        assert.doesNotMatch(shader.fragmentShader, /outgoingLight \*=/)
        assert.match(shader.fragmentShader, /indirectDiffuse \+= BRDF_Lambert/)
        assert.match(shader.fragmentShader, /pavingAlbedo \* facingGround \* lowerTree \* contact/)
        assert.equal(shader.uniforms.leafOffsets.value, offsets)
        assert.match(shader.fragmentShader, /texture2D\(leafOffsets, vMapUv\)/)
        assert.equal(shader.uniforms.treeDepth.value, active.depthTexture)
        assert.equal(active.depthTexture!.compareFunction, LessEqualCompare)
        assert.equal(active.depthTexture!.minFilter, LinearFilter)
        const m = shader.uniforms.treeProjections.value[0]
        const pos = part.geometry.attributes.position
        for (let j = 0; j < pos.count; j++) {
          const point = new Vector3().fromBufferAttribute(pos, j)
          const height = new Vector4(...point.toArray(), 1).dot(
            shader.uniforms.treeHeightAxis.value,
          )
          assert.ok(Math.abs(height - point.clone().applyMatrix4(part.matrix).z) < 1e-6)
          const ndc = point.clone().applyMatrix4(m)
          assert.ok(ndc.toArray().every((x) => Math.abs(x) < 1))
          assert.ok(point.applyMatrix4(part.matrix).project(camera).distanceTo(ndc) < 1e-6)
        }
      }
    },
  } as unknown as WebGLRenderer
  return { shadow, gl, renders, restored: () => active === original, disposed: () => disposed }
}

test('camphor captures leaf cutouts and bark once per lighting orientation', () => {
  const { shadow, gl, renders, restored, disposed } = fixture()
  for (const cylinder of [false, false, true, true]) {
    shadow.update(gl, cylinder)
    assert.ok(restored())
  }
  assert.equal(renders.length, 2)
  const [x, y, z] = SUN_POSITION
  const expected = new Vector3(-x, z, -y)
    .normalize()
    .applyAxisAngle(new Vector3(0, 0, 1), -plant.turn)
  assert.ok(renders[0].distanceTo(expected) < 1e-6)
  assert.ok(renders[1].z < -0.999)
  shadow.dispose()
  assert.ok(disposed())
})

test('failed tree pass restores the target and retries next frame', () => {
  const { shadow, gl, renders, restored } = fixture()
  const render = gl.render
  gl.render = () => {
    throw new Error('draw failure')
  }
  assert.throws(() => shadow.update(gl, true), /draw failure/)
  assert.ok(restored())
  gl.render = render
  shadow.update(gl, true)
  assert.equal(renders.length, 1)
  shadow.dispose()
})

test('view offsets project like a world-space step toward the eye in both sun orientations', () => {
  for (const cylinder of [false, true]) {
    const { shadow, gl } = fixture()
    const render = gl.render
    gl.render = (scene, camera) => {
      render(scene, camera)
      const step = new Vector3(0.4, 0.15, 0.7).normalize().multiplyScalar(0.14)
      const expected = step
        .clone()
        .applyAxisAngle(new Vector3(1, 0, 0), Math.PI / 2)
        .applyAxisAngle(new Vector3(0, 0, 1), -plant.turn)
        .divideScalar(plant.height)
      expected.project(camera).sub(new Vector3().project(camera)).multiplyScalar(0.5)
      const offsets = leafOffset(plant, new Texture())
      offsets.update(camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse))
      assert.ok(step.applyMatrix3(offsets.uniforms.worldToShadow.value).distanceTo(expected) < 1e-7)
    }
    shadow.update(gl, cylinder)
    shadow.dispose()
  }
})

test('flat street packs individual turns and the cylinder reuses one shadow', () => {
  const plants = [0, 1, 2].map((turn) => ({ ...plant, turn }))
  const part = {
    geometry: new BoxGeometry(),
    matrix: new Matrix4(),
    material: new MeshPhongMaterial(),
    depth: new MeshDepthMaterial(),
  }
  const shadow = camphorShadow([part], plants, new Texture())
  const regions: number[][] = []
  let target: WebGLRenderTarget
  const gl = {
    autoClear: true,
    autoClearDepth: true,
    getRenderTarget: () => null,
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    setRenderTarget: (next: WebGLRenderTarget) => {
      target = next
    },
    render() {
      assert.ok(target.scissorTest && target.scissor.equals(target.viewport))
      regions.push(target.viewport.toArray())
    },
  } as unknown as WebGLRenderer
  const shader = { ...ShaderLib.phong, uniforms: {} } as WebGLProgramParametersWithUniforms
  part.material.onBeforeCompile(shader, gl)
  const views = shader.uniforms.treeProjections.value as Matrix4[]
  shadow.update(gl, false)
  shadow.update(gl, false)
  assert.deepEqual(regions, [
    [0, 0, 384, 384],
    [384, 0, 384, 384],
    [0, 384, 384, 384],
  ])
  assert.ok(!views[0].equals(views[1]))
  shadow.update(gl, true)
  shadow.update(gl, true)
  assert.equal(regions.length, 4)
  assert.deepEqual(regions[3], [0, 0, 1024, 1024])
  assert.ok(views.every((view) => view.equals(views[0])))
  assert.equal(shader.uniforms.treeGrid.value, 1)
  shadow.dispose()
})
