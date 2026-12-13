import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three'
import { TUNING } from './tuning.ts'

const SIZE = 128
const TAU = Math.PI * 2
const CYCLES = 7
const sine = Float64Array.from({ length: SIZE }, (_, i) => Math.sin((i * TAU) / SIZE))

/**
 * A narrow directional spectrum around the configured wave. Integer wave
 * counts close exactly on both edges. The whole band travels at the central
 * deep-water phase velocity so animation needs just a texture translation.
 */
function band({ heading, length, steepness }: (typeof TUNING.water.waves)[number], index: number) {
  const span = length * CYCLES
  const dx = Math.cos(heading)
  const dz = Math.sin(heading)
  const speed = Math.sqrt((9.81 * length) / TAU)
  const velocity: [number, number] = [speed * dx, speed * dz]
  const field = new Float32Array(SIZE * SIZE * 3)
  let power = 0
  let seed = index + 1
  for (let x = -10; x <= 10; x++) {
    for (let z = -10; z <= 10; z++) {
      // More spread across the wind breaks long crests into shorter arcs.
      const along = dx * x + dz * z - CYCLES
      const across = dz * x - dx * z
      const weight = Math.exp(-0.5 * (along ** 2 + (across / 1.9) ** 2))
      if (weight < 0.08) continue
      power += weight ** 2
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const phase = seed >>> 25
      const k = TAU / span
      const amplitude = weight / (k * Math.hypot(x, z))
      // One lookup table is exact on this lattice, including the cosine
      // needed for both analytic derivatives (a quarter turn ahead).
      for (let j = 0; j < SIZE; j++) {
        let p = phase + z * j
        for (let i = 0; i < SIZE; i++, p += x) {
          const offset = (j * SIZE + i) * 3
          const slope = k * amplitude * sine[(p + SIZE / 4) & (SIZE - 1)]
          field[offset] += amplitude * sine[p & (SIZE - 1)]
          field[offset + 1] += x * slope
          field[offset + 2] += z * slope
        }
      }
    }
  }

  // Give each signed channel its full byte range, then restore the RMS
  // steepness of the original single sinusoid in the shader's decode scales.
  let h = 0
  let s = 0
  for (let i = 0; i < field.length; i += 3) {
    h = Math.max(h, Math.abs(field[i]))
    s = Math.max(s, Math.abs(field[i + 1]), Math.abs(field[i + 2]))
  }
  const bytes = new Uint8Array(SIZE * SIZE * 4)
  for (let i = 0; i < SIZE * SIZE; i++) {
    bytes[4 * i] = Math.round(127.5 * (1 + field[3 * i] / h))
    bytes[4 * i + 1] = Math.round(127.5 * (1 + field[3 * i + 1] / s))
    bytes[4 * i + 2] = Math.round(127.5 * (1 + field[3 * i + 2] / s))
    bytes[4 * i + 3] = 255
  }
  const map = new DataTexture(bytes, SIZE, SIZE)
  map.wrapS = map.wrapT = RepeatWrapping
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  const scale = steepness / Math.sqrt(power)
  return { map, span, velocity, height: h * scale, slope: s * scale }
}

/** Sample at (world.xz - velocity * seconds) / span. Signed RGB stores h, dh/dx, dh/dz. */
export const waveMaps = TUNING.water.waves.map(band)

// Geometry can settle well before the reflected ripples disappear.
export const displacementFade = [12, 38] as const
