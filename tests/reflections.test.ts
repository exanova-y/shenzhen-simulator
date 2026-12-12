// Echoes off facades by the image-source method: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { air, echoes, type Wall } from '../src/acoustics/reflections.ts'

// A long, tall facade along x = 10, and a short low one along y = 30.
const tower: Wall = { a: [10, -50], b: [10, 50], height: 60, id: 0 }
const kiosk: Wall = { a: [-2, 30], b: [2, 30], height: 3, id: 1 }
const flat = { count: 4, reach: 100, backing: 2, heights: [1.7, 1.7] as [number, number] }

test('the image is the speaker mirrored in the wall, and the path runs from it to the ear', () => {
  const [echo] = echoes([0, 0], [0, 6], [tower], flat)
  assert.deepEqual(echo.image, [20, 0])
  assert.ok(Math.abs(echo.path - Math.hypot(20, 6)) < 1e-9)
  // It bounces where that line crosses the wall: halfway, since speaker and ear are equally far out.
  assert.deepEqual(echo.hit, [10, 3])
})

test('no echo off a wall the speaker and the ear are on opposite sides of', () => {
  assert.equal(echoes([0, 0], [15, 0], [tower], flat).length, 0)
})

test('the wall right behind the cabinet is its backing, not an echo', () => {
  assert.equal(echoes([9, 0], [0, 0], [tower], flat).length, 0)
})

test('the bounce must land on the wall itself, and below its roof', () => {
  // Off the end of the short kiosk wall.
  assert.equal(echoes([20, 0], [20, 5], [kiosk], flat).length, 0)
  // On it, but heard from up in the air: the bounce is above its 3 m roof.
  assert.equal(echoes([0, 0], [0, 5], [kiosk], { ...flat, heights: [0.7, 40] }).length, 0)
  assert.equal(echoes([0, 0], [0, 5], [kiosk], flat).length, 1)
})

test('echoes come shortest first, and none past reach', () => {
  const found = echoes([0, 0], [0, 6], [kiosk, tower], flat)
  assert.deepEqual(
    found.map((e) => e.wall),
    [0, 1],
  )
  assert.equal(echoes([0, 0], [0, 6], [tower], { ...flat, reach: 15 }).length, 0)
})

test('the air dulls a distant sound and leaves a near one bright', () => {
  assert.ok(air(1) > 18000)
  assert.ok(air(40) < air(10))
  assert.equal(air(1000), 2500)
})
