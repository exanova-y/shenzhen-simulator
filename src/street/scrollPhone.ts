/**
 * Walkers reading their phones are scrolling the same feed as the rooftop
 * guards: five-second clips from the same songs, a swipe between each. Unlike
 * a guard's stint, a walker never puts the phone away, so the feed runs on.
 * Each walker is offset in time, so the street does not swipe in unison. No three.js.
 */
import { choose } from '../acoustics/songbook.ts'
import { FEED } from './vigil.ts'
import { CROWD } from '../speeches.ts'

const PERIOD = FEED.length + FEED.swipe
// s between neighbours' feeds; irrational against PERIOD, so offsets do not line up.
const STAGGER = 2.718

/** The clip walker `i` is playing at `time`, and how far into it; null mid-swipe. */
export function scrolling(
  i: number,
  time: number,
): { clip: number; song: number; offset: number } | null {
  const t = time + i * STAGGER
  const clip = Math.floor(t / PERIOD)
  const offset = t - clip * PERIOD
  if (offset >= FEED.length) return null
  // A fixed shuffle of walker and clip: the same feed on every load, different on every swipe.
  const song = choose((Math.abs(clip * 7919 + i * 104729) % 9973) / 9973)
  return { clip, song, offset }
}

// What is said to the phone, and after walking into someone: words in speeches/crowd.ts.
export const { reactions: REACTIONS, apologies: APOLOGIES } = CROWD
// s into a clip the joke lands, and how long the reaction stays up.
const PUNCHLINE = [2, 3.6]

const pick = (lines: string[], i: number, k: number) =>
  lines[Math.abs((k * 7919 + i * 104729) >> 3) % lines.length]

/** What walker `i`, scrolling, says at `time`: a reaction on about half the clips, else nothing. */
export function reaction(i: number, time: number): string | null {
  const now = scrolling(i, time)
  if (!now || now.offset < PUNCHLINE[0] || now.offset >= PUNCHLINE[1]) return null
  return (now.clip + i) % 2 === 0 ? pick(REACTIONS, i, now.clip) : null
}

/** What walker `i` says on walking into someone at `bump` (clock seconds). */
export const apology = (i: number, bump: number) => pick(APOLOGIES, i, Math.floor(bump * 10))
