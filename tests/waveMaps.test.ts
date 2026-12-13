import assert from 'node:assert/strict'
import { test } from 'node:test'
import { LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping } from 'three'
import { TUNING } from '../src/rendering/tuning.ts'
import { waveMaps } from '../src/rendering/waveMaps.ts'

test('the four bands travel at their own deep-water phase velocities', () => {
  assert.equal(waveMaps.length, 4)
  for (const [i, { map, velocity }] of waveMaps.entries()) {
    const { length, heading } = TUNING.water.waves[i]
    const speed = Math.sqrt((9.81 * length) / (2 * Math.PI))
    assert.ok(Math.abs(velocity[0] - speed * Math.cos(heading)) < 1e-9)
    assert.ok(Math.abs(velocity[1] - speed * Math.sin(heading)) < 1e-9)
    assert.equal(map.image.width, 128)
    assert.equal(map.image.height, 128)
    assert.equal(map.colorSpace, NoColorSpace)
    assert.equal(map.wrapS, RepeatWrapping)
    assert.equal(map.wrapT, RepeatWrapping)
    assert.equal(map.magFilter, LinearFilter)
    assert.equal(map.minFilter, LinearMipmapLinearFilter)
    assert.equal(map.generateMipmaps, true)
  }
})

test('decoded slopes match height differences, including across both repeating edges', () => {
  for (const [i, { map, height, span, slope }] of waveMaps.entries()) {
    const { width: n, data } = map.image
    assert.ok(data)
    const h = (x: number, z: number) =>
      (data[4 * (((z + n) % n) * n + ((x + n) % n))] / 127.5 - 1) * height
    let energy = 0
    let error = 0
    let mean = 0
    for (let z = 0; z < n; z++) {
      for (let x = 0; x < n; x++) {
        const offset = 4 * (z * n + x)
        const dx = (data[offset + 1] / 127.5 - 1) * slope
        const dz = (data[offset + 2] / 127.5 - 1) * slope
        const step = (2 * span) / n
        const deviation = Math.hypot(
          dx - (h(x + 1, z) - h(x - 1, z)) / step,
          dz - (h(x, z + 1) - h(x, z - 1)) / step,
        )
        // Allow for finite differencing and the two quantized height samples.
        assert.ok(deviation < 0.09 * slope)
        mean += h(x, z)
        energy += dx * dx + dz * dz
        error += deviation ** 2
      }
    }
    assert.ok(Math.sqrt(error / energy) < 0.05)
    assert.ok(Math.abs(mean / (n * n)) < height / 1000)
    const expected = TUNING.water.waves[i].steepness / Math.SQRT2
    assert.ok(Math.abs(Math.sqrt(energy / (n * n)) - expected) < 0.001 * expected)
  }
})

test('rebuilding the spectrum reproduces each distinct band byte for byte', async () => {
  const fresh = await import(new URL('../src/rendering/waveMaps.ts?repeat', import.meta.url).href)
  for (const [index, { map }] of waveMaps.entries()) {
    assert.deepEqual(map.image.data, fresh.waveMaps[index].map.image.data)
    for (const previous of waveMaps.slice(0, index)) {
      assert.notDeepEqual(map.image.data, previous.map.image.data)
    }
  }
})
