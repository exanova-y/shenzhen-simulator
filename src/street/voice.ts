// Who is saying what, across every script in the street.
import { custody } from './jensenAwareness.ts'
import { utterance } from './dialogue.ts'
import { audience } from './guzeyAudience.ts'
import { CURSE, QUIET, QUOTES, remark, RUIN } from './jensenMonologue.ts'
import { seeded } from './polygon.ts'
import { timeline } from './timeline.ts'
import type { Line, Speaker, Utterance } from './timeline.ts'

// Keeps the robbed Jensen's line ids clear of the keynote quotes', so the bubble redraws when he starts.
const ROBBED = 1e6
const STUNG = 0.6 // seconds after the card leaves his hand before he curses

/**
 * What a robbed Jensen says: the curse, a beat after the card leaves his hand,
 * and straight after it that the company is thirty days from going out of
 * business; then his other quotes again, in a random order drawn for this
 * theft, the pair coming round again after them. Laid out once per theft and kept.
 */
let robbed: { at: number; say: (time: number) => Utterance | null } | null = null
function aftermath(at: number) {
  if (robbed?.at !== at) {
    const random = seeded(Math.floor(at * 1000) + 1)
    const roster = QUOTES.filter((quote) => quote !== CURSE && quote !== RUIN)
    // Fisher–Yates: a fair shuffle, the same in every engine for the same seed.
    for (let i = roster.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[roster[i], roster[j]] = [roster[j], roster[i]]
    }
    const scenes: Line[][] = [
      [
        ['jensen', CURSE],
        ['jensen', RUIN],
      ],
      ...roster.map((text): Line[] => [['jensen', text]]),
    ]
    robbed = { at, say: timeline(scenes, { quiet: QUIET, first: STUNG }) }
  }
  return robbed.say
}

/** What Jensen says at `time`: his quotes, or once his card is gone, the curse and then his quotes at random. */
function jensen(time: number): Utterance | null {
  const { robbedAt } = custody.situation
  if (robbedAt === null) return remark(time)
  const now = aftermath(robbedAt)(time - robbedAt)
  return now && { ...now, id: ROBBED + now.id }
}

/**
 * The line being said by the lake at `time`: Alexey's answer to the walker first,
 * then Yudhister's "Oh dear." as he faints; nothing else while the walker has him
 * taken aback; otherwise the pair's own talk.
 */
export function lakeside(time: number): Utterance | null {
  return (
    audience.line(time) ?? audience.aside(time) ?? (audience.hushed(time) ? null : utterance(time))
  )
}

/** The line `speaker` is saying at clock time `time` (seconds), or null if silent. */
export function said(speaker: Speaker, time: number): Utterance | null {
  const now = speaker === 'jensen' ? jensen(time) : lakeside(time)
  return now?.speaker === speaker ? now : null
}
