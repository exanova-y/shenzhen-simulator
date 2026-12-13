// The cranes' rounds (sinusoidalFerry.ts): run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FERRY, flight, laid, layTime, weave, type Vec3 } from '../src/physics/sinusoidalFerry.ts'

const near = (a: Vec3, b: Vec3, metres = 0.01) =>
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < metres, `${a} is not ${b}`)

const tops: Vec3[] = Array.from({ length: 20 }, (_, k): Vec3 => [k * 10, 50, 40])
const roosts: Vec3[] = [
  [0, -150, 120],
  [0, 150, 120],
]

test('a leg starts and ends exactly at its ends, and weaves between', () => {
  const [a, b]: Vec3[] = [
    [0, 0, 100],
    [0, 200, 40],
  ]
  near(weave(a, b, 0, 1.3), a)
  near(weave(a, b, 1, 1.3), b)
  const mid = weave(a, b, 0.5, 0)
  assert.ok(mid[2] > 70 + FERRY.arch / 2, 'arches above the straight line')
})

test('each hall appears the moment a laden crane reaches it, a crane at a time', () => {
  const halls = tops.length
  let before = laid(0, halls)
  assert.equal(before, Math.floor(halls * FERRY.standing))
  for (let k = before; k < halls; k++) {
    const t = layTime(k, halls)
    assert.equal(laid(t - 0.01, halls), k, `hall ${k} not yet laid`)
    assert.equal(laid(t, halls), k + 1, `hall ${k} laid on arrival`)
    // Exactly one crane is over hall k at that moment, still laden or just set it down.
    const over = Array.from({ length: FERRY.cranes }, (_, i) => flight(i, t - 1e-6, tops, roosts))
    const carrier = over.filter((f) => f.hall === k && f.laden)
    assert.equal(carrier.length, 1)
    near(carrier[0].at, tops[k], 0.1)
    before = k + 1
  }
  assert.equal(laid(1e6, halls), halls, 'never more than there are')
})

test('cranes go out laden and come back empty, from and to the roosts', () => {
  const half = FERRY.period / 2
  const out = flight(0, 1e-6, tops, roosts)
  assert.ok(out.laden)
  assert.ok(
    roosts.some((r) => Math.hypot(r[0] - out.at[0], r[1] - out.at[1], r[2] - out.at[2]) < 0.1),
  )
  assert.ok(!flight(0, half + 1, tops, roosts).laden)
})

test('inside a data centre’s reach a crane is above its roof, except lowering straight onto the hall', () => {
  const top: Vec3 = [0, 0, 40]
  const over = { reach: 20, height: 46 }
  const pass: Vec3 = [80, 30, 6]
  for (let t = 0; t < FERRY.period * FERRY.cranes; t += 0.05) {
    for (let i = 0; i < FERRY.cranes; i++) {
      const { at } = flight(i, t, [top], roosts, pass, [over])
      const across = Math.hypot(at[0] - top[0], at[1] - top[1])
      if (across < 1e-3) assert.ok(at[2] >= top[2] - 1e-6, `below the hall at ${at}`)
      else if (across < over.reach - 1e-3)
        assert.ok(at[2] >= over.height - 1e-6, `in the building at ${at}`)
    }
  }
})
