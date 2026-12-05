// The walker as a system: the same step the scene runs, on the real relief, with a stand-in camera.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import type { RootState } from '@react-three/fiber'
import type { Camera } from 'three'
import { GameState } from '../src/gameState.ts'
import { Relief } from '../src/physics/collision.ts'
import { relief } from '../src/physics/relief.ts'
import { Throng } from '../src/physics/throng.ts'
import { walking, Walker, type Terrain } from '../src/scene/walker.ts'
import type { Street } from '../src/street/types.ts'

const street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
) as Street
const solids = new Relief(relief(street))
const terrain: Terrain = {
  extent: street.extent,
  relief: solids,
  throng: new Throng([], solids),
  cell: null,
  spans: [],
}

// The lake's east bank, where a first visit starts (walkSpawn.ts): three.js has north at −z.
const eye = () => {
  const position = { x: 13.6, y: 1.7, z: -3.8 }
  const camera = { position, rotation: { set() {} } } as unknown as Camera
  return { camera, position }
}
const frame = (camera: Camera, at: number) =>
  ({ camera, clock: { elapsedTime: at } }) as unknown as RootState

test('held W walks the walker forward; released, they stand', () => {
  const walker = new Walker()
  const { camera, position } = eye()
  walker.held.add('KeyW')
  for (let f = 0; f < 30; f++) walker.step(camera, f / 60, 1 / 60, terrain)
  const walked = Math.hypot(position.x - 13.6, position.z + 3.8)
  // 6 m/s for half a second, less whatever the bank's edge takes off.
  assert.ok(walked > 1 && walked <= 3.01, `walked ${walked} m`)
  walker.held.clear()
  const stood = { ...position }
  walker.step(camera, 0.6, 1 / 60, terrain)
  assert.deepEqual([position.x, position.z], [stood.x, stood.z])
})

test('once the game is over the walking system no longer moves the walker', () => {
  const game = new GameState()
  const walker = new Walker()
  const { camera, position } = eye()
  const systems = [walking(walker, terrain)]
  walker.held.add('KeyW')
  game.run(systems, frame(camera, 0), 1 / 60)
  const moved = () => Math.hypot(position.x - 13.6, position.z + 3.8)
  assert.ok(moved() > 0, 'walks under the loader')
  game.transition('playing')
  game.transition('gameover')
  const stopped = moved()
  game.run(systems, frame(camera, 1), 1 / 60)
  assert.equal(moved(), stopped)
})
