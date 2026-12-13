/**
 * The narrator's arm gestures while they speak to Alexey: the arms come up as
 * they start and stay up, each move plays
 * from a resting pose and back to it, and between moves the hands hold still.
 * Pure: a function of the line and the time into it. No three.js.
 */
import { ALEXEY } from '../speeches.ts'
import { phrasing } from '../street/timeline.ts'

export const RISE = 0.4 // s to bring the arms up at the first word
export const DROP = 0.5 // s to let them fall once done

export type Move = 'up-down' | 'left-right' | 'up' | 'right' | 'up-right' | 'down'

/** The user's choreography: one move a phrase, in this order, round again if the phrases outlast it. */
export const CHOREOGRAPHY: Move[] = [
  'up-down',
  'left-right',
  'up',
  'up',
  'right',
  'up-right',
  'up-right',
  'down',
]

/** Seconds each move takes, out from rest and back. */
export const LENGTH: Record<Move, number> = {
  'up-down': 1,
  'left-right': 1.4,
  up: 1.1,
  right: 1.1,
  'up-right': 1.1,
  down: 1.2,
}

/** Where the hands are: how far up into view (0–1), and shifted right and up from rest (metres). */
export interface Pose {
  up: number
  right: number
  high: number
}

const ease = (u: number) => u * u * (3 - 2 * u)
// Out quickly, held, back to rest: the shape of every move but the two that swing through.
const held = (u: number) => (u < 0.25 ? ease(u / 0.25) : u > 0.7 ? ease((1 - u) / 0.3) : 1)

const EXCURSIONS: Record<Move, (u: number) => Omit<Pose, 'up'>> = {
  'up-down': (u) => ({
    right: 0,
    high: 0.07 * Math.sin(2 * Math.PI * u),
  }),
  // Left first, then right, then home.
  'left-right': (u) => ({
    right: -0.12 * Math.sin(2 * Math.PI * u),
    high: 0,
  }),
  up: (u) => ({ right: 0, high: 0.09 * held(u) }),
  right: (u) => ({ right: 0.13 * held(u), high: 0.01 * held(u) }),
  'up-right': (u) => ({ right: 0.1 * held(u), high: 0.09 * held(u) }),
  down: (u) => ({ right: 0, high: -0.07 * held(u) }),
}

/** The moves and their start times, for a line said over `seconds`. */
export function gestures(text: string, seconds: number): { start: number; move: Move }[] {
  // One beat centred in each third of the recording, independent of subtitle breaks.
  if (text === ALEXEY.complain.speech) {
    return Array.from({ length: 3 }, (_, i) => ({
      start: ((i + 0.5) * seconds) / 3 - LENGTH['up-down'] / 2,
      move: 'up-down' as const,
    }))
  }
  return phrasing(text, seconds).map(({ start }, k) => ({
    start,
    move: CHOREOGRAPHY[k % CHOREOGRAPHY.length],
  }))
}

/** Where the hands are `t` seconds into a line said over `seconds`. */
export function pose(runs: { start: number; move: Move }[], seconds: number, t: number): Pose {
  const last = runs.at(-1)
  // A short line ("hey!") keeps the arms up until its one move is through.
  const end = Math.max(seconds, last ? last.start + LENGTH[last.move] : 0)
  const up =
    t < 0 ? 0 : t < end ? ease(Math.min(1, t / RISE)) : 1 - ease(Math.min(1, (t - end) / DROP))
  for (const { start, move } of runs) {
    const u = (t - start) / LENGTH[move]
    if (u >= 0 && u < 1) return { up, ...EXCURSIONS[move](u) }
  }
  return { up, right: 0, high: 0 }
}
