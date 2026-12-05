// The flautist: when he plays, how far he carries, and where he sits. Run with `pnpm test`.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { HORN, reception } from '../src/acoustics/airtime.ts'
import { FLUTE, playing, REST } from '../src/acoustics/recital.ts'
import { Relief } from '../src/physics/collision.ts'
import { relief } from '../src/physics/relief.ts'
import { routes } from '../src/street/crowd.ts'
import { FLAUTIST, footprint } from '../src/street/flautist.ts'
import { contains, distanceToLine } from '../src/street/polygon.ts'
import type { Street } from '../src/street/types.ts'

const LENGTH = 133.6 // seconds: the recording
const street = JSON.parse(
  readFileSync(new URL('../src/street/street.json', import.meta.url), 'utf8'),
) as Street

test('the recording plays from the start, rests, then plays again from the start', () => {
  assert.equal(playing(0, LENGTH), 0)
  assert.equal(playing(60, LENGTH), 60)
  assert.equal(playing(LENGTH + REST / 2, LENGTH), null)
  assert.equal(playing(LENGTH + REST + 5, LENGTH), 5)
  assert.equal(playing(-1, LENGTH), null)
})

const eye = (east: number, north: number) => ({ x: east, y: 1.7, z: -north })

test('the flute is loud beside him, softer than a horn, and silent past its reach', () => {
  const at: [number, number] = [0, 0]
  const near = reception(at, eye(0, 1.5), 0, null, FLUTE).level
  assert.ok(near > 0.3 && near < HORN.peak, `near ${near}`)
  assert.ok(reception(at, eye(0, 20), 0, null, FLUTE).level < near / 4)
  assert.equal(reception(at, eye(0, FLUTE.reach + 1), 0, null, FLUTE).level, 0)
})

test('the horn is heard exactly as before the source was made a parameter', () => {
  const at: [number, number] = [3, 4]
  for (const north of [1, 10, 60, 119, 130])
    assert.deepEqual(
      reception(at, eye(0, north), 0.4, null),
      reception(at, eye(0, north), 0.4, null, HORN),
    )
})

test('he sits on open paving by a tree, clear of every walking lane', () => {
  const world = new Relief(relief(street))
  for (const corner of footprint(FLAUTIST)) {
    assert.ok(
      street.surfaces.some((s) => contains(s.outline, corner)),
      'on paving',
    )
    assert.ok(
      world.at(corner).every((s) => s.kind === 'skin'),
      'nothing else stands there',
    )
    for (const lane of routes(street, world))
      assert.ok(distanceToLine(lane, corner) > 1.5, 'off the lanes')
  }
})
