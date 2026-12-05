// Refining large triangles for the curved torus: run with `pnpm test`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BoxGeometry, PlaneGeometry, Triangle, Vector3 } from 'three'
import { refine } from '../src/scene/refine.ts'

const plane = new PlaneGeometry(500, 40)
const fine = refine(plane, 6)
const position = fine.attributes.position
const corner = (v: number) => new Vector3().fromBufferAttribute(position, v)

test('no edge is longer than the limit', () => {
  for (let v = 0; v < position.count; v += 3) {
    const [a, b, c] = [corner(v), corner(v + 1), corner(v + 2)]
    for (const edge of [a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)])
      assert.ok(edge <= 6 + 1e-6)
  }
})

test('the surface keeps its area, its plane and its uv range', () => {
  let area = 0
  for (let v = 0; v < position.count; v += 3)
    area += new Triangle(corner(v), corner(v + 1), corner(v + 2)).getArea()
  assert.ok(Math.abs(area - 500 * 40) < 1e-3, `area ${area}`)
  for (let v = 0; v < position.count; v++) assert.equal(position.getZ(v), 0)
  const uv = fine.attributes.uv
  for (let v = 0; v < uv.count; v++) assert.ok(uv.getX(v) >= 0 && uv.getX(v) <= 1)
})

test('each material group is refined in place and keeps its material', () => {
  const box = refine(new BoxGeometry(30, 2, 2), 6)
  assert.equal(box.groups.length, 6)
  const total = box.groups.reduce((sum, group) => sum + group.count, 0)
  assert.equal(total, box.attributes.position.count)
  assert.deepEqual(
    box.groups.map((group) => group.materialIndex),
    [0, 1, 2, 3, 4, 5],
  )
})

test('neighbouring triangles agree on every split: no cracks', () => {
  // A crack is an edge inside the surface that only one triangle has.
  const key = (v: number) => `${position.getX(v).toFixed(4)},${position.getY(v).toFixed(4)}`
  const seen = new Map<string, number>()
  for (let v = 0; v < position.count; v += 3)
    for (const [p, q] of [
      [v, v + 1],
      [v + 1, v + 2],
      [v + 2, v],
    ]) {
      const edge = [key(p), key(q)].sort().join('|')
      seen.set(edge, (seen.get(edge) ?? 0) + 1)
    }
  const onRim = (point: string) => {
    const [x, y] = point.split(',').map(Number)
    return Math.abs(Math.abs(x) - 250) < 1e-3 || Math.abs(Math.abs(y) - 20) < 1e-3
  }
  for (const [edge, count] of seen) {
    if (count === 2) continue
    assert.equal(count, 1, edge)
    assert.ok(edge.split('|').every(onRim), `crack along ${edge}`)
  }
})
