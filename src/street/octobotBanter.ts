// Two octobots chatting: they take turns, each line coming on average three seconds after the
// other's, so a conversation sounds like back-and-forth rather than two octobots chirping at
// random. No three.js.
import { seeded } from './polygon.ts'
import { OCTOBOTS } from '../speeches.ts'

/** Friendly things said to another octobot (speeches/octobots.ts). */
export const BANTER = OCTOBOTS.banter
// Seconds from one line's start to the next's: 3 on average. A line is shown for less than the
// shortest gap, so the two bubbles alternate rather than overlap.
const GAP: [number, number] = [2.2, 3.8]
const SHOWN = 2
/** Metres apart within which two octobots are close enough to chat. */
export const EARSHOT = 3.5

interface Conversation {
  /** whose turn it is: 0 the first of the pair, 1 the second */
  speaker: 0 | 1
  /** seconds on the clock when the current line started, and the next one starts */
  said: number
  next: number
  line: string
}

/** Every conversation going on, kept from step to step so the turns carry on. */
export class Banter {
  private readonly talks = new Map<string, Conversation>()
  private readonly random: () => number

  constructor(seed = 21) {
    this.random = seeded(seed)
  }

  private pick() {
    return BANTER[Math.floor(this.random() * BANTER.length)]
  }

  /**
   * Steps the conversations of the given `pairs` of octobots at `time`, starting any that are
   * new (the first of the pair opens) and dropping any that have ended. Returns what each
   * octobot is saying now: absent if it is in no conversation, null if it is listening.
   */
  step(time: number, pairs: [number, number][]): Map<number, string | null> {
    const saying = new Map<number, string | null>()
    const live = new Set<string>()
    for (const pair of pairs) {
      const key = pair.join('-')
      live.add(key)
      let talk = this.talks.get(key)
      if (!talk) {
        talk = { speaker: 0, said: time, next: time + this.gap(), line: this.pick() }
        this.talks.set(key, talk)
      }
      while (time >= talk.next) {
        talk.speaker = talk.speaker === 0 ? 1 : 0
        talk.said = talk.next
        talk.next += this.gap()
        talk.line = this.pick()
      }
      const line = time - talk.said < SHOWN ? talk.line : null
      saying.set(pair[talk.speaker], line)
      saying.set(pair[1 - talk.speaker], null)
    }
    for (const key of this.talks.keys()) if (!live.has(key)) this.talks.delete(key)
    return saying
  }

  private gap() {
    return GAP[0] + this.random() * (GAP[1] - GAP[0])
  }
}
