/**
 * The plan of a footstep on a bamboo walkway (the ink-v2 flooded street's split
 * culms on stilts). A pine plank's step is a broad noise band, but a culm is a
 * sealed tube between nodes and rings at a few inharmonic pitches, so a step is
 * two or three decaying modes, and a loosely lashed neighbour sometimes knocks
 * back a moment later. Pure, so node:test checks it without Web Audio.
 * Next agent: culmKnock.ts plays this plan; footstep.ts routes 'bamboo' there.
 */

export interface Mode {
  /** Hz */
  frequency: number
  /** seconds to fade out */
  decay: number
  /** linear gain */
  peak: number
}

export interface Strike {
  modes: Mode[]
  /** a neighbouring culm's answering knock: seconds after, its modes; null when the lashing holds */
  rattle: { delay: number; modes: Mode[] } | null
}

// Tube modes of a ~40 mm culm span, roughly 1 : 1.6 : 2.4. Inharmonic on
// purpose: a harmonic series would read as a pitched note, not hollow wood.
const TUBE: Mode[] = [
  { frequency: 560, decay: 0.12, peak: 0.34 },
  { frequency: 900, decay: 0.08, peak: 0.22 },
  { frequency: 1340, decay: 0.05, peak: 0.12 },
]
const CULM_SPREAD = 0.08 // ±8 %: each step lands on a different culm, cut from a different stem
const MODE_SPREAD = 0.02 // ±2 % per mode, so the chord itself shifts a little
const RATTLE_CHANCE = 0.4 // loose lashings answer about two steps in five
const RATTLE_LEVEL = 0.3 // the neighbour is only nudged, so it is much fainter

const vary = (value: number, spread: number, random: () => number) =>
  value * (1 + (random() * 2 - 1) * spread)

function culm(scale: number, level: number, random: () => number): Mode[] {
  // The third mode drops out on some steps: a heel on a node damps the upper ring.
  const count = random() < 0.35 ? 2 : 3
  return TUBE.slice(0, count).map(({ frequency, decay, peak }) => ({
    frequency: vary(frequency * scale, MODE_SPREAD, random),
    decay: vary(decay, 0.2, random),
    peak: vary(peak * level, 0.2, random),
  }))
}

/** The plan of one bamboo step: which modes ring, and whether a neighbour rattles. */
export function culmStrike(random: () => number = Math.random): Strike {
  const modes = culm(vary(1, CULM_SPREAD, random), 1, random)
  if (random() >= RATTLE_CHANCE) return { modes, rattle: null }
  // The neighbour is a different culm: a little higher or lower, never the same pitch.
  const offset = (random() < 0.5 ? -1 : 1) * vary(0.15, 0.4, random)
  return {
    modes,
    rattle: { delay: vary(0.045, 0.5, random), modes: culm(1 + offset, RATTLE_LEVEL, random) },
  }
}
