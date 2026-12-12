import assert from 'node:assert/strict'
import test from 'node:test'
import { hex, oklab, shade, srgb, table } from '../src/chroma/lut.ts'
import { PAINTED, SPRING } from '../src/chroma/palette.ts'

const gap = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])

test('OKLab round-trips display colour', () => {
  const samples: [number, number, number][] = [
    [0.1, 0.5, 0.9],
    [1, 1, 1],
    [0, 0, 0],
    [0.7, 0.2, 0.3],
  ]
  for (const c of samples) {
    const back = srgb(oklab(...c))
    back.forEach((v, i) => assert.ok(Math.abs(v - c[i]) < 1e-4, `${c} → ${back}`))
  }
})

test('each paint maps close to itself', () => {
  for (const [name, h] of Object.entries(PAINTED)) {
    const d = gap(shade(hex(h)), hex(h))
    assert.ok(d < 0.03, `${name} moved ${d.toFixed(3)}`)
  }
})

test('a coloured shade is drawn toward its paint and turned violet', () => {
  // A sunlit leaf green, in shade: darker, so it should lean purple (a up, b down).
  const leaf = oklab(0.25, 0.4, 0.1)
  const out = shade(leaf)
  const green = hex(SPRING.freshGreen)
  assert.ok(out[1] > green[1] && out[2] < green[2], `shade ${out}`)
})

test('greys keep their hue in light and take violet in the dark', () => {
  const mid = shade(oklab(0.75, 0.75, 0.75))
  assert.ok(Math.hypot(mid[1], mid[2]) < 0.01, `light grey tinted ${mid}`)
  const dark = shade(oklab(0.12, 0.12, 0.12))
  assert.ok(dark[1] > 0.005 && dark[2] < -0.005, `dark grey not violet ${dark}`)
})

test('the table is size³ RGBA with black and white near the corners', () => {
  const size = 9
  const t = table(size)
  assert.equal(t.length, size ** 3 * 4)
  const at = (x: number, y: number, z: number) => [
    ...t.slice(((z * size + y) * size + x) * 4, ((z * size + y) * size + x) * 4 + 3),
  ]
  assert.ok(
    at(8, 8, 8).every((v) => v > 240),
    `white → ${at(8, 8, 8)}`,
  )
  assert.ok(
    at(0, 0, 0).every((v) => v < 30),
    `black → ${at(0, 0, 0)}`,
  )
})
