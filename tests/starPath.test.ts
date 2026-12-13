import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { starGrowth, captureRail, MAX_STARS } from '../src/scene/starPath.ts'
import { glareAt, glareGeometry, GLARE_WIDTH, poseStar } from '../src/scene/starGlare.ts'
import { blastOpacity } from '../src/scene/blastLight.ts'

const tip = new Vector3(-0.58, -0.32, 0.5)
function path(depth: number) {
  const camera = new PerspectiveCamera(70, 16 / 9, 0.2, 5000)
  camera.position.set(3, 1.6, -360)
  camera.rotateY(0.4)
  camera.updateMatrixWorld()
  const shift = new Vector3(0, 0, -360)
  const chest = camera.localToWorld(new Vector3(0.25, -0.4, -depth))
  const rail = captureRail(1, camera, tip, chest, shift)
  return { camera, shift, chest, rail }
}

test('the rail spans the sprite and the wrapped target at even projected intervals', () => {
  for (const depth of [1.2, 3, 5, 12]) {
    const { camera, shift, chest, rail } = path(depth)
    const stars = rail.stars
    assert.ok(stars.length >= 6 && stars.length <= MAX_STARS)
    const end = chest.clone().project(camera)
    stars.forEach(({ at }, i) => {
      const screen = at.clone().add(shift).project(camera)
      const expected = tip.clone().lerp(end, i / (stars.length - 1))
      assert.ok(Math.hypot(screen.x - expected.x, screen.y - expected.y) < 1e-9)
    })
    camera.position.x += 1
    assert.ok(stars.at(-1)!.at.clone().add(shift).distanceTo(chest) < 1e-9)
  }
})

test('upright glints grow from 5 to 50 metres even when looking up', () => {
  const camera = new PerspectiveCamera(70, 16 / 9, 0.2, 5000)
  camera.rotateX(0.6)
  camera.updateMatrixWorld()
  const target = camera.localToWorld(new Vector3(0, 0, -8))
  const { stars, facing } = captureRail(1, camera, tip, target, new Vector3())
  assert.equal(stars[0].height, 5)
  assert.equal(stars.at(-1)!.height, 50)
  const geometry = glareGeometry()
  geometry.computeBoundingBox()
  stars.forEach(({ at, height }, i) => {
    if (i) assert.ok(height > stars[i - 1].height)
    const pose = poseStar(new Matrix4(), facing, at, height * starGrowth(0.3))
    const bounds = geometry.boundingBox!.clone().applyMatrix4(pose)
    assert.ok(Math.abs((bounds.max.y + bounds.min.y) / 2 - at.y) < 1e-5)
    assert.ok(Math.abs(bounds.max.y - bounds.min.y - height) < 1e-5)
  })
})

test('the glints sweep from the player outward and expire after the beam', () => {
  const { stars } = path(4).rail
  assert.equal(stars[0].delay, 0)
  for (const [i, star] of stars.entries()) {
    if (i) assert.ok(star.delay > stars[i - 1].delay)
    assert.equal(starGrowth(-0.001 - star.delay), 0)
    assert.equal(starGrowth(-star.delay) > 0, i === 0)
    assert.ok(starGrowth(0.5 - star.delay) > 0)
    assert.equal(starGrowth(4 - star.delay), 1)
    assert.ok(blastOpacity(4) > 0)
    assert.equal(blastOpacity(5), 0)
  }
})

test('the window cross has long horizontal rays, a diffuse halo and no hard border', () => {
  const grid = glareGeometry()
  const { position, color } = grid.attributes
  assert.equal(position.count, color.count)
  assert.ok(glareAt(0, 0) > glareAt(0.1, 0))
  assert.ok(glareAt(0.1, 0) > glareAt(0, 0.1))
  assert.ok(glareAt(0, 0.1) > glareAt(0.07, 0.07))
  assert.ok(glareAt(0.07, 0.07) > 0)
  assert.equal(glareAt(GLARE_WIDTH / 2, 0), 0)
  assert.equal(glareAt(0, 0.5), 0)
  for (let i = 0; i < position.count; i++) {
    const expected = glareAt(position.getX(i), position.getY(i))
    assert.ok(Math.abs(color.getX(i) - expected) < 1e-6)
  }
})
