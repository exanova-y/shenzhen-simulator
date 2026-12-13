// What Jensen says from the bow of his boat, and when: things Jensen Huang
// has said in keynotes, interviews and commencement speeches, close to the
// words as reported, and one in his spirit. One quote at a time, with a pause between.
import { timeline, type Line } from './timeline.ts'
import { JENSEN } from '../speeches.ts'

export const { curse: CURSE, ruin: RUIN, quotes: QUOTES } = JENSEN

export const QUIET = 12 // seconds between quotes

/** The quote Jensen is saying at clock time `time` (seconds), if any. */
export const remark = timeline(
  QUOTES.map((text): Line[] => [['jensen', text]]),
  { quiet: QUIET, first: 3 }, // 3 s: offset from the lake, so the two do not keep starting together
)
