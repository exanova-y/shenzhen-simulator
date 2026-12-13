import {
  blastLight,
  rainbowBands,
  ringPose,
  CROSS,
  GLARE_START,
  glareCenter,
  glareHeight,
  blastOpacity,
} from '../src/scene/blastLight.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { Relief } from '../src/physics/collision.ts'
import { relief } from '../src/physics/relief.ts'
import { Throng } from '../src/physics/throng.ts'
import { RAILGUN } from '../src/physics/railgunImpulse.ts'
import { audience } from '../src/street/guzeyAudience.ts'
import { Walker } from '../src/scene/walker.ts'
import { canal } from '../src/street/water.ts'
import type { Street } from '../src/street/types.ts'
import data from '../src/street/street.json' with { type: 'json' }

const street = data as Street
const solids = new Relief(relief(street))
const terrain = {
  extent: street.extent,
  relief: solids,
  throng: new Throng([], solids),
  cell: null,
  spans: [],
}
const [x, y] = canal(street).seats[0].position

test('impact pulls the walker out of close range on the real bank and allows a repeat', () => {
  const walker = new Walker()
  const camera = new PerspectiveCamera(70, 16 / 9)
  camera.rotation.order = 'YXZ'
  camera.position.set(13.6, 1.7, -3.8)
  const survey = (t: number) =>
    audience.survey(
      [x, y, 0.1],
      { eye: [camera.position.x, -camera.position.z, 1.7], look: [0, -1, 0] },
      t,
      true,
    )
  const distance = () => Math.hypot(camera.position.x - x, -camera.position.z - y)
  survey(0)
  assert.ok(audience.act('railgun'))
  const hit = -audience.beamTime(0)!
  const start = distance()
  for (let i = 0; i <= 90; i++) {
    const time = hit + i / 60
    walker.step(camera, time, 1 / 60, terrain)
    survey(time)
    if (i < 18) assert.equal(distance(), start)
    assert.ok(camera.position.y >= 1.69)
  }
  assert.ok(distance() > 8 && distance() <= RAILGUN.viewDistance + 0.01, String(distance()))
  camera.updateMatrixWorld()
  for (const z of [0.1, RAILGUN.height + 0.1]) {
    const p = new Vector3(x, z, -y).project(camera)
    assert.ok(Math.abs(p.x) < 0.01 && Math.abs(p.y) < 1)
  }
  assert.ok(walker.pitch.current > 0)
  assert.deepEqual(audience.offered, ['railgun'])
  assert.ok(audience.act('railgun'))
  const end = distance()
  for (let i = 91; i <= 180; i++) walker.step(camera, hit + i / 60, 1 / 60, terrain)
  assert.equal(distance(), end)
  survey(hit + 10)
  assert.deepEqual(audience.offered, [])
})

test('the central glare reaches 50 metres and fades out at both sides', () => {
  const geometry = blastLight()
  const { position, color } = geometry.attributes
  let peak = 0
  let center = 0
  for (let i = 0; i < position.count; i++) {
    const z = position.getY(i) * RAILGUN.height
    const x = Math.abs(position.getX(i))
    peak = Math.max(peak, z)
    if (x === 0 && Math.abs(z - CROSS) < 0.001) center = color.getW(i)
    if (x === 0.5) assert.equal(color.getW(i), 0)
  }
  assert.equal(peak, 50)
  assert.equal(center, 1)
  geometry.dispose()
})

test('the rainbow follows the rising glare and dissolves five seconds after impact', () => {
  for (const t of [0.12, 0.4, 0.8, 2.7]) {
    assert.ok(Math.abs(glareCenter(t) / glareHeight(t) - CROSS / RAILGUN.height) < 1e-6)
  }
  assert.equal(glareCenter(0.8), CROSS)
  assert.ok(GLARE_START > 0 && GLARE_START < RAILGUN.beam)
  assert.equal(blastOpacity(-0.1), 0)
  assert.equal(blastOpacity(0), 1)
  assert.equal(blastOpacity(2.5), 0.5)
  for (let frame = 1; frame <= 300; frame++) {
    assert.ok(blastOpacity(frame / 60) < blastOpacity((frame - 1) / 60))
  }
  assert.ok(blastOpacity(2.7) > blastOpacity(4))
  assert.ok(blastOpacity(4) > 0)
  assert.equal(blastOpacity(5), 0)
  assert.equal(blastOpacity(6), 0)
})

test('each radius has a street-tangent circle and a horizontal circle throughout the rise', () => {
  for (const ring of ['inner', 'outer']) {
    const pair = rainbowBands.filter((band) => band.ring === ring)
    assert.deepEqual(
      pair.map((band) => band.plane),
      ['tangent', 'level'],
    )
    for (const t of [0.2, 0.5, 1]) {
      const center = glareCenter(t)
      const [upright, level] = pair.map(({ plane }) =>
        ringPose(plane, ring === 'inner' ? 15 : 41, center),
      )
      assert.equal(upright.height - upright.radius, 0)
      assert.equal(upright.tilt, Math.PI / 2)
      assert.equal(level.radius, upright.radius)
      assert.equal(level.height, center)
      assert.equal(level.tilt, 0)
    }
  }
})
