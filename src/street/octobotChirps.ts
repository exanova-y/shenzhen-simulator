// What the octobots say: a smiley, a heart or a cute emoji now and then, and once in a while
// a little quote. No three.js.
import { OCTOBOTS } from '../speeches.ts'

// Their words are in speeches/octobots.ts.
const { chirps: CHIRPS, splashes: SPLASHES, greetings: GREETINGS } = OCTOBOTS
/** Now and then, on land, instead of a chirp. */
export const QUOTES = OCTOBOTS.quotes

// Seconds a chirp stays up, and the gap between one chance to chirp and the next.
const SHOWN = 2.8
const PERIOD = 14
// Of those chances, the share taken: so most of the time an octobot is quiet.
const CHANCE = 0.45
const GREETING = 3 // seconds a greeting stays up
// Of the chirps on land, the share that are quotes instead. A quote stays up long enough to read,
// and outlasts its clip (the longest, "born too late…", is 6.6 s).
const QUOTED = 0.25
const QUOTE_SHOWN = 7
// Said when the walker runs into it, one of these per bump, up a little longer than a chirp.
export const BUMPED = OCTOBOTS.bumped
const BUMP = 3.5

/** A repeatable 0–1 number for octobot `bot`'s `n`th chance, so a chirp holds while shown. */
function hash(bot: number, n: number): number {
  const x = Math.sin(bot * 127.1 + n * 311.7) * 43758.5453
  return x - Math.floor(x)
}

/** What octobot `bot` says for a while after the walker runs into it at `bumped`, or null. */
export function reaction(bot: number, time: number, bumped: number | null) {
  if (bumped === null || time - bumped >= BUMP) return null
  return BUMPED[Math.floor(hash(bot, bumped * 10) * BUMPED.length)]
}

/**
 * What octobot `bot` is saying at `time`, or null. Run into (at `bumped`), it says so first.
 * `latched` is when it last started following someone (null if never), so it greets them;
 * otherwise it chirps on its own schedule, staggered per octobot so they do not all speak at once.
 */
export function chirp(
  bot: number,
  time: number,
  swimming: boolean,
  latched: number | null,
  bumped: number | null = null,
) {
  const ouch = reaction(bot, time, bumped)
  if (ouch) return ouch
  if (latched !== null && time - latched < GREETING)
    return GREETINGS[Math.floor(hash(bot, Math.floor(latched)) * GREETINGS.length)]
  const offset = hash(bot, -1) * PERIOD
  const n = Math.floor((time + offset) / PERIOD)
  if (hash(bot, n) > CHANCE) return null
  const quoting = !swimming && hash(bot + 0.25, n) < QUOTED
  if ((time + offset) % PERIOD > (quoting ? QUOTE_SHOWN : SHOWN)) return null
  const lines = quoting ? QUOTES : swimming ? SPLASHES : CHIRPS
  return lines[Math.floor(hash(bot + 0.5, n) * lines.length)]
}
