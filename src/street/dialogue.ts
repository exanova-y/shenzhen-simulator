// What Yudhister and Guzey say to each other by the lake, and when.
import { taken } from './diction.ts'
import { timeline, type Line } from './timeline.ts'
import { LAKESIDE } from '../speeches.ts'

export const EXCHANGES: Line[][] = LAKESIDE

/** The line being said by the lake at clock time `time` (seconds), if anyone is talking. */
export const utterance = timeline(EXCHANGES, {
  quiet: 22, // seconds of silence between conversations: they talk sometimes
  first: 5, // the first conversation starts soon after arriving
  // A recorded line holds the floor until its take has played out.
  spoken: ([speaker, text]) => (speaker === 'jensen' ? undefined : taken(speaker, text)),
})
