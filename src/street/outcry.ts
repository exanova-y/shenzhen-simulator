import { APOLOGIES } from './scrollPhone.ts'
import { CROWD } from '../speeches.ts'

/**
 * What someone the walker walks into says, in the two seconds they look round
 * (throng.ts HEED). Startled, not yet cross: the angry lines are retort.ts's.
 */
export const OUTCRIES = CROWD.outcries

/** Every line said on a bump, either side of it: spoken aloud, not just bubbled. */
export const BUMPED = new Set([...OUTCRIES, ...APOLOGIES])

/** What walker `i` says on being walked into, heeding until `until` (clock seconds). */
export function outcry(i: number, until: number): string {
  // Each bump gets its own pick, but one bump keeps its line for the whole look round.
  const k = Math.floor(until * 10) * 7919 + i * 104729
  return OUTCRIES[Math.abs(k >> 3) % OUTCRIES.length]
}

/** A voice pitch for walker `i`, 0.8–1.5, so a crowd of synthesised outcries is not one person. */
export const timbre = (i: number) => 0.8 + ((i * 37) % 8) / 10
