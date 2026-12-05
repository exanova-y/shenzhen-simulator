// Electricity from the ziplines and the solar rows: run with `pnpm test`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { CAPACITY, generate, Grid, sunlight } from '../src/physics/dynamo.ts'
import type { Vertical } from '../src/physics/motion.ts'
import { cellOf, inside } from '../src/physics/torus.ts'
import { clip, ride } from '../src/physics/trolley.ts'
import { ropeways, type Span } from '../src/street/ropeway.ts'
import type { Street } from '../src/street/types.ts'

const street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
) as Street
const spans = ropeways(street, (p) => inside(cellOf(street)!, p, 5))
const DT = 1 / 60
const MASS = 70
const G = 9.81
const body = (height: number): Vertical => ({ height, velocity: 0, flying: false, floor: height })

/** Joules harvested riding a span from its high mast; `brake` decides per frame. */
function harvest(s: Span, brake: (speed: number) => boolean): number {
  const r = clip([s], [s.high[0], s.high[1]], s.decks[0])!
  const v = body(s.decks[0])
  let joules = 0
  for (let time = 0; r.t < 1 && time < 300; time += DT) {
    const before = { t: r.t, speed: r.speed }
    ride(r, v, brake(r.speed), DT)
    joules += generate(s, before, r, DT) * DT
  }
  assert.ok(r.t >= 1, 'stalled')
  return joules
}

test('a full ride harvests energy, less than the potential energy lost', () => {
  for (const s of spans) {
    const drop = s.high[2] - s.low[2]
    const joules = harvest(s, () => false)
    const wh = (joules / 3600).toFixed(2)
    assert.ok(joules > 0, `nothing from ${drop.toFixed(0)} m`)
    assert.ok(joules < MASS * G * drop, `${wh} Wh from ${drop.toFixed(0)} m`)
  }
})

test('braking harvests at least as much as letting it run: less goes to drag', () => {
  for (const s of spans) {
    const free = harvest(s, () => false)
    const braked = harvest(s, (speed) => speed > 6)
    assert.ok(braked >= free * 0.999, `${braked.toFixed(0)} J braked < ${free.toFixed(0)} J free`)
  }
})

test('generate never goes negative, even when the rider speeds up', () => {
  const s = spans[0]
  assert.equal(generate(s, { t: 0.5, speed: 1 }, { t: 0.5, speed: 30 }, DT), 0)
  assert.equal(generate(s, { t: 0.5, speed: 5 }, { t: 0.5, speed: 5 }, 0), 0)
})

test('sunlight falls with cloud, and an east or west row yields less than a south one', () => {
  let last = Infinity
  for (let c = 0; c <= 1; c += 0.1) {
    const w = sunlight(3, 0, c)
    assert.ok(w < last && w > 0, `coverage ${c.toFixed(1)}: ${w.toFixed(0)} W`)
    last = w
  }
  assert.ok(sunlight(3, Math.PI / 2, 0) < sunlight(3, 0, 0))
  assert.ok(sunlight(3, -Math.PI / 2, 0) < sunlight(3, 0, 0))
  assert.ok(Math.abs(sunlight(2, 0, 0) * 3 - sunlight(3, 0, 0) * 2) < 1e-9, 'not per panel')
  // Three 1.7 m² modules square to a clear noon sun: about a kilowatt.
  assert.ok(sunlight(3, 0, 0) > 700 && sunlight(3, 0, 0) < 1200)
})

test('a cell fills to capacity and no further; its readout settles on the inflow', () => {
  const grid = new Grid(2)
  assert.ok(grid.charge(0) > 0 && grid.charge(0) < 1)
  for (let t = 0; t < 5; t += DT) {
    grid.feed(0, 200, DT)
    grid.step(DT)
  }
  assert.ok(Math.abs(grid.power(0) - 200) < 200 * 0.02, `reads ${grid.power(0)} W`)
  assert.equal(grid.power(1), 0)
  grid.feed(0, 1e6, (CAPACITY * 3600) / 1e4)
  assert.equal(grid.charge(0), 1)
  grid.feed(0, 500, 10)
  assert.equal(grid.charge(0), 1)
})
