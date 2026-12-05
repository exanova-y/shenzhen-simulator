// The torus's slow random wind, and a glider carried by it: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { launch } from '../src/physics/aerofoil.ts'
import { Relief } from '../src/physics/collision.ts'
import { settle, soar } from '../src/physics/flight.ts'
import type { Vertical } from '../src/physics/motion.ts'
import { Wind, type Air } from '../src/physics/wind.ts'

const DT = 1 / 60

test('the same seed blows the same weather', () => {
  const [a, b] = [new Wind(7), new Wind(7)]
  for (let i = 0; i < 600; i++) assert.deepEqual(a.step(DT), b.step(DT))
})

test('a light breeze on average, wandering slowly', () => {
  const wind = new Wind(1)
  let [square, lagged, count] = [0, 0, 0]
  let before = wind.air.east
  // An hour of frames, sampled each second: spread, and how alike seconds apart are.
  for (let s = 0; s < 3600; s++) {
    for (let i = 0; i < 60; i++) wind.step(DT)
    square += wind.air.east ** 2
    lagged += wind.air.east * before
    before = wind.air.east
    count++
  }
  const spread = Math.sqrt(square / count)
  assert.ok(spread > 1.5 && spread < 2.5, `east spread ${spread.toFixed(2)} m/s`)
  // e^(−1/30) ≈ 0.97: a second later the wind is nearly the same.
  assert.ok(lagged / square > 0.9, `correlation ${(lagged / square).toFixed(2)}`)
})

test('a glider is carried downwind and lifted by an updraft', () => {
  const open = new Relief([])
  const fly = (air: Air) => {
    const g = launch(20, 0, 0)
    const body: Vertical = { height: 100, velocity: 0, flying: true, floor: 0 }
    let at: [number, number] = [0, 0]
    for (let t = 0; t < 10; t += DT) {
      at = soar(g, body, at, open, [], { pitch: 0, yaw: 0, brake: false }, air, DT) as [
        number,
        number,
      ]
      settle(g, body, air, DT)
    }
    return { at, height: body.height }
  }
  const calm = fly({ east: 0, north: 0, up: 0 })
  const blown = fly({ east: 3, north: 0, up: 1 })
  assert.ok(Math.abs(blown.at[0] - calm.at[0] - 30) < 1, `drift ${blown.at[0] - calm.at[0]} m`)
  assert.ok(Math.abs(blown.height - calm.height - 10) < 0.5)
})
