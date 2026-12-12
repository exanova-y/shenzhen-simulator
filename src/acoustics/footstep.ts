/**
 * A footstep synthesised in Web Audio: a filtered noise burst for the scuff or
 * crunch of the surface, over a short low thud for the heel. Each material sets
 * the band, ring and length; jitter keeps consecutive steps from sounding alike.
 */
import type { Material } from '../physics/relief.ts'
import { culmKnock } from './culmKnock.ts'
import { envelope, jitter, noise, NOISE_SECONDS } from './noise.ts'

interface Recipe {
  filter: BiquadFilterType
  /** Hz, centre or corner of the band */
  band: number
  /** resonance: high rings like a plank, low is a broad scuff */
  q: number
  peak: number
  /** seconds */
  attack: number
  length: number
  /** the heel: Hz, seconds, peak; none on soft ground */
  thud?: [frequency: number, length: number, peak: number]
}

// Bamboo is left out: a culm rings at tube modes a single noise band cannot make (culmKnock.ts).
const RECIPES: Record<Exclude<Material, 'bamboo'>, Recipe> = {
  // Granite slabs: a crisp, short tap.
  stone: {
    filter: 'bandpass',
    band: 3200,
    q: 1.2,
    peak: 0.3,
    attack: 0.002,
    length: 0.05,
    thud: [110, 0.06, 0.3],
  },
  // Roofs: like stone, a little duller.
  concrete: {
    filter: 'bandpass',
    band: 1800,
    q: 1,
    peak: 0.28,
    attack: 0.002,
    length: 0.06,
    thud: [95, 0.07, 0.32],
  },
  // Road: gritty and dull.
  asphalt: {
    filter: 'bandpass',
    band: 900,
    q: 0.8,
    peak: 0.3,
    attack: 0.003,
    length: 0.07,
    thud: [80, 0.08, 0.32],
  },
  // Bridge planks: a hollow knock that rings.
  wood: {
    filter: 'bandpass',
    band: 420,
    q: 5,
    peak: 0.6,
    attack: 0.003,
    length: 0.14,
    thud: [170, 0.12, 0.4],
  },
  // Planter lawn: a soft swish, no heel.
  grass: { filter: 'bandpass', band: 2500, q: 0.6, peak: 0.16, attack: 0.03, length: 0.16 },
  // Hedge tops and crowns: a dry crunch of leaves.
  foliage: { filter: 'highpass', band: 3000, q: 0.7, peak: 0.2, attack: 0.01, length: 0.22 },
  // Corrugated galvanised tin: a bright clang that rings, over the low boom of
  // the whole sheet flexing between purlins.
  metal: {
    filter: 'bandpass',
    band: 2600,
    q: 7,
    peak: 0.5,
    attack: 0.002,
    length: 0.28,
    thud: [62, 0.2, 0.45],
  },
}

/** Plays one step on `material` into `out`. */
export function footstep(context: BaseAudioContext, out: AudioNode, material: Material): void {
  if (material === 'bamboo') return culmKnock(context, out)
  const { filter, band, q, peak, attack, length, thud } = RECIPES[material]
  const now = context.currentTime
  const span = jitter(length, 0.15)

  const scuff = context.createBufferSource()
  scuff.buffer = noise(context)
  const shape = context.createBiquadFilter()
  shape.type = filter
  shape.frequency.value = jitter(band, 0.15)
  shape.Q.value = q
  scuff
    .connect(shape)
    .connect(envelope(context, jitter(peak, 0.2), attack, span))
    .connect(out)
  scuff.start(now, Math.random() * (NOISE_SECONDS - span))
  scuff.stop(now + span + 0.05)

  if (!thud) return
  const [frequency, decay, level] = thud
  const heel = context.createOscillator()
  heel.frequency.setValueAtTime(jitter(frequency, 0.1), now)
  heel.frequency.exponentialRampToValueAtTime(frequency * 0.6, now + decay)
  heel.connect(envelope(context, jitter(level, 0.2), 0.004, decay)).connect(out)
  heel.start(now)
  heel.stop(now + decay + 0.05)
}
