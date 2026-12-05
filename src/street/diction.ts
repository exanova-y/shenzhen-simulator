// Recorded speech: which file holds a line, and how long it runs.
import takes from './diction.json' with { type: 'json' }

/** Who a take is voiced by: the lakeside pair, and the scooter riders shouting in Mandarin. */
export type Voice = 'guzey' | 'yudhister' | 'rider'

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

/** Path of a line's take under public/sounds. */
export function takeFile(voice: Voice, text: string): string {
  return `voices/${voice}-${hash(text)}.mp3`
}

/** Seconds the take of a line runs, or undefined if it has not been recorded. */
export function taken(voice: Voice, text: string): number | undefined {
  return RECORDED[voice][text]
}
