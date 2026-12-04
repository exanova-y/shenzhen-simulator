/**
 * When the walker's feet make a sound. Each surface is a domain: paving, road,
 * planks, grass, water. Moving within a domain sounds its step every stride;
 * crossing into another sounds the new one once, at once (a plunge, for
 * water). Standing still or in the air is silent. No
 * three.js, no Web Audio; the acoustics turn these cues into sound.
 */
import type { Material } from './relief.ts'

/** What the feet are on this frame: a material, water, or nothing (airborne). */
export type Footing = Material | 'water' | null

/** A plunge's strength is 0–1; a step sounds like its footing. */
export type Cue =
  { kind: 'plunge'; strength: number } | { kind: 'step'; footing: Material | 'water' }

// Steps per minute, as a metronome counts them: a brisk walk, and a jogger's cadence.
export const WALK_BPM = 130
export const RUN_BPM = 180
// Slower than this is shuffling or standing, which makes no sound.
const MOVING = 0.5 // m/s
// Falling from a jump's peak (0.9 m) lands at √(2·G·1.15) ≈ 4.8 m/s, so full strength.
const HARD_LANDING = 4.5 // m/s
const SOFT = 0.3 // a step down off the bank still splashes audibly
// Landing faster than this (a jump, a drop off a planter) sounds a step; a kerb does not.
const LANDING = 2.5 // m/s

export interface Frame {
  footing: Footing
  /** horizontal metres per second actually travelled */
  speed: number
  /** vertical velocity before this frame's landing, negative when falling */
  fall: number
  running: boolean
}

export class Gait {
  private footing: Footing = null
  /** the domain last stood in; kept through a jump, so landing where you left is no crossing */
  private domain: Footing = null
  // Half a stride in, so the first sound comes a half stride after setting off.
  private stride = 0.5

  step({ footing, speed, fall, running }: Frame, dt: number): Cue | null {
    const airborne = this.footing === null
    const from = this.domain
    this.footing = footing
    if (footing === null) return null
    this.domain = footing
    // Crossing a boundary rings the new domain once. Not at the very start: nothing was crossed.
    if (from !== null && from !== footing) {
      // A full stride until the next, so the crossing and a step do not double up.
      this.stride = 0
      if (footing !== 'water') return { kind: 'step', footing }
      return { kind: 'plunge', strength: Math.min(1, Math.max(SOFT, -fall / HARD_LANDING)) }
    }
    if (airborne && -fall > LANDING) {
      this.stride = 0
      return { kind: 'step', footing }
    }
    if (speed < MOVING) {
      // Standing still: the next stride starts afresh rather than sounding at once.
      this.stride = 0.5
      return null
    }
    this.stride += ((running ? RUN_BPM : WALK_BPM) / 60) * dt
    if (this.stride < 1) return null
    this.stride -= 1
    return { kind: 'step', footing }
  }
}
