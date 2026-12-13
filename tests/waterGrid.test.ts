import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ShapeUtils, type Shape } from 'three'
import { toShape } from '../src/scene/geometry.ts'
import { waterGrid } from '../src/scene/waterGrid.ts'
import { WORLD } from '../src/street/world.ts'

function inspect(shape: Shape, coarse: boolean) {
  const geometry = waterGrid(shape)
  const { position, uv, normal, waveWeight } = geometry.attributes
  const index = geometry.getIndex()!.array
  const edges = new Set<number>()
  const size = position.count
  const x = (i: number) => position.getX(i)
  const y = (i: number) => position.getY(i)
  let maxLength = 0
  let area = 0
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2]
    const cross = (x(b) - x(a)) * (y(c) - y(a)) - (x(c) - x(a)) * (y(b) - y(a))
    assert.ok(cross > 0, 'nondegenerate and facing +Z')
    area += cross / 2
    for (let k = 0; k < 3; k++) {
      const u = index[i + k],
        v = index[i + ((k + 1) % 3)]
      maxLength = Math.max(maxLength, Math.hypot(x(u) - x(v), y(u) - y(v)))
      // Cancel oppositely wound edges, leaving the rim and any cracks.
      if (!edges.delete(v * size + u)) edges.add(u * size + v)
    }
  }
  const expected =
    Math.abs(ShapeUtils.area(shape.getPoints())) -
    shape.holes.reduce((sum, ring) => sum + Math.abs(ShapeUtils.area(ring.getPoints())), 0)
  assert.ok(Math.abs(area - expected) < 0.001, `${area} vs ${expected}`)
  assert.ok(maxLength < (coarse ? 6 : 0.6), `longest edge ${maxLength}`)
  const rim = new Set<string>()
  for (const edge of edges) {
    const i = edge % size
    assert.equal(waveWeight.getX(i), 0, 'a displaced vertex on an open edge')
    rim.add(`${x(i)},${y(i)}`)
  }
  assert.equal(rim.size, edges.size, 'each boundary vertex has one outgoing edge')
  for (let i = 0; i < size; i++) {
    assert.equal(normal.getZ(i), 1)
    assert.equal(uv.getX(i), x(i))
    assert.equal(uv.getY(i), y(i))
    const w = waveWeight.getX(i)
    assert.ok(coarse ? w === 0 : w >= 0 && w <= 1)
  }
  return { rim, triangles: index.length / 3 }
}

test('indexed canal and lake preserve area, wave pitch and shared flood boundaries', () => {
  const basins = WORLD.water.basins
  const canals = basins.map((ring) => inspect(toShape(ring), false))
  const total = canals.reduce((sum, canal) => sum + canal.triangles, 0)
  assert.ok(total > 25000 && total < 75000, `${total} canal triangles`)
  const slab = toShape(
    [
      [-250, -250],
      [250, -250],
      [250, 250],
      [-250, 250],
    ],
    basins,
  )
  const flood = inspect(slab, true)
  assert.ok(flood.triangles < 110000)
  for (const canal of canals)
    for (const point of canal.rim) {
      assert.ok(flood.rim.delete(point), `bank mismatch at ${point}`)
    }
  for (const point of flood.rim) {
    const [x, y] = point.split(',').map(Number)
    assert.equal(Math.max(Math.abs(x), Math.abs(y)), 250, 'only the slab perimeter remains')
  }
})

test('the 55 cm taper pins the outline and reaches full amplitude in open water', () => {
  const shape = toShape([
    [0, 0],
    [2, 0],
    [2, 2],
    [0, 2],
  ])
  const { position, waveWeight } = waterGrid(shape).attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i)
    const distance = Math.min(x, y, 2 - x, 2 - y)
    assert.ok(Math.abs(waveWeight.getX(i) - Math.min(distance / 0.55, 1)) < 1e-6)
  }
})
