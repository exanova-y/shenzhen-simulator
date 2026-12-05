// Ziplines on the real street, and a ride down each: run with `pnpm test`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import type { Vertical } from '../src/physics/motion.ts'
import { cellOf, inside } from '../src/physics/torus.ts'
import { commute, commuters } from '../src/physics/commute.ts'
import { clip, HANG, ride } from '../src/physics/trolley.ts'
import { surface } from '../src/street/buildingSections.ts'
import { contains } from '../src/street/polygon.ts'
import { grade, hang, MAST, ropeways, run, type Span } from '../src/street/zipline.ts'
import type { Point, Street } from '../src/street/types.ts'

const street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
) as Street
const cell = cellOf(street)!
const spans = ropeways(street, (p) => inside(cell, p, 5))
const DT = 1 / 60
const body = (height: number): Vertical => ({ height, velocity: 0, flying: false, floor: height })
/** Standing on the roof at the foot of the high mast. */
const departure = (s: Span) => clip([s], [s.high[0], s.high[1]], s.decks[0])

function roofOf([x, y]: Point) {
  return street.buildings.find((b) => contains(b.footprint, [x, y]))
}

test('one building in four strings a cable, each from its own roof to another', () => {
  assert.equal(spans.length, Math.ceil(street.buildings.length / 4))
  const roofs = spans.flatMap((s) => [roofOf([s.high[0], s.high[1]]), roofOf([s.low[0], s.low[1]])])
  assert.ok(roofs.every(Boolean), 'a mast stands off any roof')
  const launches = roofs.filter((_, i) => i % 2 === 0)
  assert.equal(new Set(launches).size, launches.length, 'a roof launches two cables')
  spans.forEach((_, i) => assert.notEqual(roofs[2 * i], roofs[2 * i + 1]))
  spans.forEach((s, i) => {
    assert.equal(s.high[2], surface(roofs[2 * i]!) + MAST)
    assert.equal(s.low[2], surface(roofs[2 * i + 1]!) + MAST)
  })
  assert.deepEqual(
    ropeways(street, (p) => inside(cell, p, 5)),
    spans,
    'the same on every load',
  )
})

test('every cable falls all the way, and clears the roofs between', () => {
  for (const s of spans) {
    const ends = [roofOf([s.high[0], s.high[1]]), roofOf([s.low[0], s.low[1]])]
    for (let t = 0; t <= 1; t += 0.01) {
      assert.ok(grade(s, t) < -0.02, `flat at ${t}: ${grade(s, t)}`)
      const [x, y, z] = hang(s, t)
      const under = roofOf([x, y])
      if (under && !ends.includes(under)) assert.ok(z - HANG > under.height + 6, 'through a roof')
    }
  }
})

test('the cable is caught from its roof beside the mast, not from the street', () => {
  for (const s of spans) {
    assert.ok(departure(s), 'out of reach on the roof')
    assert.equal(clip([s], [s.high[0], s.high[1]], 0), null)
    assert.equal(clip([s], [s.low[0], s.low[1]], s.decks[1]), null, 'caught at the arrester')
  }
})

test('gravity carries a rider to the far roof, and the arrester sets them down gently', () => {
  for (const s of spans) {
    const r = departure(s)!
    const v = body(s.decks[0])
    let [time, fastest] = [0, 0]
    let at: Point = [0, 0]
    for (; r.t < 1 && time < 120; time += DT) {
      at = ride(r, v, false, DT)
      fastest = Math.max(fastest, r.speed)
      assert.ok(Math.abs(v.height + HANG - hang(s, r.t)[2]) < 1e-9, 'off the cable')
    }
    const note = `${run(s).toFixed(0)} m in ${time.toFixed(1)} s, peak ${fastest.toFixed(1)} m/s`
    assert.ok(r.t >= 1, `stalled at ${r.t.toFixed(2)}: ${note}`)
    assert.ok(fastest > 6 && fastest < 40, note)
    assert.ok(r.speed <= 2.1, `arrives at ${r.speed.toFixed(1)} m/s`)
    assert.ok(Math.hypot(at[0] - s.low[0], at[1] - s.low[1]) < 1e-6)
    // Feet end a step above the landing roof.
    assert.ok(v.height > s.decks[1] && v.height < s.decks[1] + 1.5)
  }
})

test('the brake stops a rider on the cable; released, they roll on', () => {
  const s = spans[0]
  const r = departure(s)!
  const v = body(s.decks[0])
  for (let t = 0; t < 3; t += DT) ride(r, v, false, DT)
  for (let t = 0; t < 30; t += DT) ride(r, v, true, DT)
  const held = r.t
  assert.equal(r.speed, 0)
  assert.ok(held < 1)
  for (let t = 0; t < 2; t += DT) ride(r, v, false, DT)
  assert.ok(r.t > held && r.speed > 0)
})

test("executives ride to a roof, then keep to the routine: everyone lands within a line's ride", () => {
  const staff = commuters(spans, Math.ceil(spans.length / 2))
  assert.equal(staff.length, 5)
  let seed = 7
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const landed = staff.map(() => false)
  // The longest line takes about 18 s; half a minute lands everyone at least once.
  for (let t = 0; t < 30; t += DT) {
    commute(staff, spans, DT, random)
    staff.forEach((c, i) => {
      if (c.activity !== 'ride') landed[i] = true
      assert.ok(c.ride.t >= -1 && c.ride.t <= 1)
    })
  }
  landed.forEach((on, i) => assert.ok(on, `executive ${i} never landed`))
})

test('a frame of riding costs far less than a frame', () => {
  const r = departure(spans[0])!
  const v = body(0)
  const begun = performance.now()
  for (let i = 0; i < 1000; i++) ride({ ...r }, v, false, DT)
  assert.ok((performance.now() - begun) / 1000 < 0.05, 'over 50 µs')
})
