/**
 * How a scooter rider leans on the horn: one of five rhythms of presses, each
 * a list of taps (when the button goes down, how long it is held). Pure, so it
 * runs under node:test without Web Audio; every draw goes through `random`.
 */
import type { Tap } from './farfield.ts'

export type Rhythm = 'double' | 'lean' | 'tantrum' | 'escalation' | 'jingle'

// The polite double tap is still the commonest; the cheeky jingle the rarest.
const WEIGHTS: [Rhythm, number][] = [
  ['double', 0.3],
  ['lean', 0.2],
  ['tantrum', 0.2],
  ['escalation', 0.2],
  ['jingle', 0.1],
]

type Random = () => number
const between = (random: Random, low: number, high: number) => low + random() * (high - low)

/** A rhythm drawn by weight. */
export function rhythm(random: Random): Rhythm {
  let draw = random() * WEIGHTS.reduce((sum, [, weight]) => sum + weight, 0)
  for (const [name, weight] of WEIGHTS) if ((draw -= weight) < 0) return name
  return WEIGHTS[WEIGHTS.length - 1][0]
}

/** Presses one after another: each hold followed by a gap drawn from `gaps`. */
function run(random: Random, holds: number[], gaps: [number, number]): Tap[] {
  let at = 0
  return holds.map((hold) => {
    const tap = { at, hold }
    at += hold + between(random, ...gaps)
    return tap
  })
}

// "Shave and a haircut … two bits", in beats of BEAT seconds: the knock everyone knows.
const BEAT = 0.16
const JINGLE = [0, 2, 3, 4, 6, 10, 12]

/** The presses for a rhythm. Every hold fits the 2 s horn takes. */
export function presses(name: Rhythm, random: Random): Tap[] {
  switch (name) {
    case 'double':
      return run(random, [between(random, 0.14, 0.2), between(random, 0.14, 0.2)], [0.1, 0.14])
    case 'lean':
      // One long, held blast: the rider is not slowing down.
      return [{ at: 0, hold: between(random, 0.9, 1.5) }]
    case 'tantrum': {
      // Five to seven jabs, short and fast: irritation, not signalling.
      const count = 5 + Math.floor(random() * 3)
      const holds = Array.from({ length: count }, () => between(random, 0.07, 0.12))
      return run(random, holds, [0.04, 0.08])
    }
    case 'escalation':
      // Beep, beep, then losing patience: BEEEEP.
      return run(random, [0.12, 0.12, between(random, 0.8, 1.1)], [0.1, 0.13])
    case 'jingle':
      return JINGLE.map((beat) => ({ at: beat * BEAT, hold: BEAT * 0.7 }))
  }
}
