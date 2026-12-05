// The remembered location survives a reload and is refused when unusable: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { recall, remember } from '../src/physics/waypoint.ts'

const extent = { width: 500, length: 500 }
function store() {
  const kept = new Map<string, string>()
  return {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  }
}

test('a remembered waypoint is recalled as it was', () => {
  const memory = store()
  const waypoint = { east: -120.5, north: 249, yaw: 1.2, pitch: -0.3 }
  remember(waypoint, memory)
  assert.deepEqual(recall(extent, memory), waypoint)
})

test('nothing remembered, rubbish, or a place off the slab gives null', () => {
  const memory = store()
  assert.equal(recall(extent, memory), null)
  memory.setItem('waypoint', '{"east":"here"}')
  assert.equal(recall(extent, memory), null)
  memory.setItem('waypoint', 'not json')
  assert.equal(recall(extent, memory), null)
  remember({ east: 251, north: 0, yaw: 0, pitch: 0 }, memory)
  assert.equal(recall(extent, memory), null)
})
