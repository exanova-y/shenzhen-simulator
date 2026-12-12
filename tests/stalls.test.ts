// The flooded street's stall sampans: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FLOTILLA } from '../src/chroma/flotilla.ts'
import type { Plank } from '../src/street/boardwalk.ts'
import { contains } from '../src/street/polygon.ts'
import { STALL, stalls } from '../src/street/stalls.ts'
import type { Bay } from '../src/street/storefronts.ts'

// Three 8 m bays along a wall at y = 0, shops facing north (+y).
const bay = (x: number) =>
  ({ center: [x, 0], along: [-1, 0], normal: [0, 1], width: 8 }) as unknown as Bay
const bays = [bay(0), bay(8), bay(16)]
// A walkway 1.6 m wide, its near edge 1 m off the wall: in the way of a stall moored in close.
const ring: [number, number][] = [
  [-10, 1],
  [30, 1],
  [30, 2.6],
  [-10, 2.6],
]
const planks = [{ ring } as Plank]

test('every shop gets a stall, the entrances none', () => {
  const placed = stalls(bays, new Map([[1, 'Lobby']]), planks, FLOTILLA.vendors)
  assert.deepEqual(
    placed.map((s) => s.bay),
    [0, 2],
  )
})

test('a stall moors clear of the walkway, along its wall, keeper posed one of two ways', () => {
  for (const stall of stalls(bays, new Map(), planks, FLOTILLA.vendors)) {
    const [x, y] = stall.center
    // Its near side is past the walkway's far edge.
    assert.ok(y - STALL.beam >= 2.6 - 1e-9, `near side at ${y - STALL.beam}`)
    assert.ok(!contains(ring, [x, y]))
    assert.ok(Math.abs(Math.abs(stall.angle) - Math.PI) < 1e-9, 'lies along the wall')
    assert.ok(['offer', 'idle'].includes(stall.hawker.pose))
  }
})

test('every other shop is out on the water; the lanes run either side of the axis', async () => {
  const { lane, STALL_LANES } = await import('../src/street/channels.ts')
  const placed = stalls([...bays, bay(24), bay(32)], new Map(), planks, FLOTILLA.vendors)
  assert.deepEqual(
    placed.map((s) => s.underway),
    [false, true, false, true, false],
  )
  const cell = { origin: [0, 0], angle: 0, start: -180, period: [60, 360] } as const
  const [a, b] = [lane(cell as never, -STALL_LANES), lane(cell as never, STALL_LANES)]
  assert.equal(a.line[0][1], -STALL_LANES)
  assert.equal(b.line[0][1], STALL_LANES)
  assert.ok(a.periodic && b.periodic)
})
