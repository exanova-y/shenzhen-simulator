// Undoing the O'Neill roll, and what the crosshair rests on: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bend, inhabit, unbend, type Triple } from '../src/physics/bend.ts'
import { sight } from '../src/physics/sightline.ts'

const EYE = 1.7
const near = (a: number, b: number, tolerance = 1e-6) => Math.abs(a - b) < tolerance

/** The unit sightline from the eye to a drawn point. */
function towards([a, c, u]: Triple): Triple {
  const length = Math.hypot(a, c, u - EYE)
  return [a / length, c / length, (u - EYE) / length]
}

test('unbend undoes bend at any height, either side of the mall', () => {
  inhabit('oneill')
  for (const p of [
    [30, 0, 0],
    [0, 80, 12],
    [-50, -200, 40],
    [120, 400, 0],
    [5, 300, 150],
  ] as Triple[]) {
    const back = unbend(bend(p))!
    p.forEach((value, i) => assert.ok(near(back[i], value), `${p} came back as ${back}`))
  }
  inhabit('torus')
  assert.equal(unbend([1, 2, 3]), null)
})

test('on bare ground the crosshair lands where it points', () => {
  inhabit('oneill')
  for (const [along, across] of [
    [30, 0],
    [0, 80],
    [-50, -200],
    [120, 400],
  ]) {
    const hit = sight(EYE, towards(bend([along, across, 0])), () => 0)!
    assert.ok(near(hit.along, along, 1e-2) && near(hit.across, across, 1e-2), `${hit.along}`)
    assert.deepEqual(hit.normal, [0, 0, 1])
  }
  inhabit('torus')
})

test('a tower in the way is hit, not the ground behind it', () => {
  inhabit('oneill')
  // A 60 m block standing 100–140 m across, between the eye and a mark at 250 m.
  const top = (_: number, across: number) => (across > 100 && across < 140 ? 60 : 0)
  const hit = sight(EYE, towards(bend([0, 250, 0])), top)!
  assert.ok(hit.across > 100 && hit.across < 140, `hit ${hit.across} m across`)
  // Seen from its near side, below its roof: the wall at 100 m, facing back toward the viewer.
  if (hit.height < 59.9) assert.ok(hit.normal[1] < -0.9 && hit.normal[2] === 0, `${hit.normal}`)
  inhabit('torus')
})
