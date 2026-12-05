import type { Playing } from './speaker.ts'

/**
 * The steady surroundings the scene reports each frame, read by the Soundscape.
 * `hum` 0..1 is the loudness of the nearest battery cabinet or inverter (higher
 * while the zipline generator feeds it); `enclosed` is true inside a shack;
 * `feed` is the TikTok clip on the nearest guard's phone, if one is playing;
 * `scroll` the same for the nearest walker reading their phone; `calls` the
 * distance in m to the nearest guard and walker on a call (Infinity if none).
 */
export const ambience: {
  hum: number
  enclosed: boolean
  feed: Playing | null
  scroll: Playing | null
  calls: { guard: number; walker: number }
} = {
  hum: 0,
  enclosed: false,
  feed: null,
  scroll: null,
  calls: { guard: Infinity, walker: Infinity },
}

/** Whichever of two phones is nearer: the mixer has one phone speaker. */
export const nearer = (a: Playing | null, b: Playing | null) =>
  a && (!b || a.distance <= b.distance) ? a : b

/**
 * What the phone speaker plays: the nearest feed, unless someone on a call is
 * nearer still. The speaker is mono and unplaced, so a listener pins whatever
 * it plays on the closest person holding a phone; a call is silent to
 * bystanders, so music then would seem to come out of the call.
 */
export function heard(): Playing | null {
  const playing = nearer(ambience.feed, ambience.scroll)
  const caller = Math.min(ambience.calls.guard, ambience.calls.walker)
  return playing && caller < playing.distance ? null : playing
}
