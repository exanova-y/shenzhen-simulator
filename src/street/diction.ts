// Recorded speech: which file holds a line, and how long it runs.
import takes from './diction.json' with { type: 'json' }
import { ALEXEY } from '../speeches.ts'

/** Who a take is voiced by: the lakeside pair, the scooter riders shouting in Mandarin, and the walker. */
export type Voice = 'guzey' | 'yudhister' | 'rider' | 'walker'

/** Seconds of each recorded line, by voice and text; written by `pnpm cast`. */
export const RECORDED: Record<Voice, Record<string, number>> = takes

/** FNV-1a: a short, stable name for a line, so a reworded line gets a fresh take. */
function hash(text: string): string {
  let h = 0x811c9dc5
  for (const char of text) {
    h ^= char.codePointAt(0) ?? 0
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(36)
}

// Takes the user has given a name, in place of the hash: kept under that name by `pnpm cast` too.
const NAMED: Partial<Record<Voice, Record<string, string>>> = {
  walker: { [ALEXEY.complain.speech]: 'raging-at-alexey' },
}

/** Path of a line's take under public/sounds. */
export function takeFile(voice: Voice, text: string): string {
  return `voices/${NAMED[voice]?.[text] ?? `${voice}-${hash(text)}`}.mp3`
}

/** Seconds the take of a line runs, or undefined if it has not been recorded. */
export function taken(voice: Voice, text: string): number | undefined {
  return RECORDED[voice][text]
}
