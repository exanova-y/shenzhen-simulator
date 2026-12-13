/**
 * What executives say on the roof: small talk between two colleagues, or one
 * side of a phone call. No three.js.
 */
import { PER_CHAR } from './timeline.ts'
import { EXECUTIVES } from '../speeches.ts'

// Their words are in speeches/rooftop.ts.
const { openers: OPENERS, topics: TOPICS, closers: CLOSERS, calls: CALLS } = EXECUTIVES

/** Lines said back to back; even ones by the first speaker, odd ones by the second, or all by one caller. */
export interface Talk {
  lines: string[]
  /** a phone call: only one voice is heard, with pauses to listen between lines */
  call: boolean
}

const LINGER = 1.4 // s a line stays up after it is spoken, as in timeline.ts
const REPLY = 0.6 // s before the other answers
const LISTEN = 4 // s of the far end talking, on a call

const pick = <T>(list: T[], u: number) => list[Math.floor(u * list.length)]

/** Small talk between two colleagues: greeting, a topic, goodbye. */
export function chat(random: () => number): Talk {
  const opener = pick(OPENERS, random())
  const topic = pick(TOPICS, random())
  const closer = pick(CLOSERS, random())
  // Two opening lines and the topic's three alternate from the first speaker,
  // so the goodbye is opened by the second.
  return { lines: [...opener, ...topic, ...closer], call: false }
}

/** One side of a phone call. */
export function call(random: () => number): Talk {
  return { lines: pick(CALLS, random()), call: true }
}

/**
 * The line `role` (0 the first speaker, 1 the second) is saying `elapsed`
 * seconds into the talk, if any, with an id unique within it.
 */
export function spoken(
  talk: Talk,
  role: 0 | 1,
  elapsed: number,
): { text: string; id: number } | null {
  let t = 0
  for (let i = 0; i < talk.lines.length; i++) {
    const text = talk.lines[i]
    const end = t + text.length * PER_CHAR + LINGER
    const mine = talk.call ? role === 0 : i % 2 === role
    if (elapsed >= t && elapsed < end) return mine && text ? { text, id: i } : null
    t = end + (talk.call ? LISTEN : REPLY)
  }
  return null
}

/** Seconds the whole talk takes. */
export function length(talk: Talk): number {
  const gap = talk.call ? LISTEN : REPLY
  return talk.lines.reduce((t, text) => t + text.length * PER_CHAR + LINGER + gap, 0)
}
