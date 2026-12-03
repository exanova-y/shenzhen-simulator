// What Yudhister and Guzey say to each other by the lake, and when. The
// timeline is a pure function of the clock so each speaker, bubble and mouth
// can read it on its own without passing state between them.

export type Speaker = 'yudhister' | 'guzey'

type Line = [Speaker, string]

const EXCHANGES: Line[][] = [
  [
    ['guzey', 'Has category theory ever predicted anything?'],
    ['yudhister', 'It predicted that a lot of different proofs were the same proof.'],
    ['guzey', "That's compression, not discovery."],
    ['yudhister', 'Compression is discovery. Ask Grothendieck.'],
    ['guzey', 'Grothendieck left mathematics to grow vegetables.'],
    ['yudhister', 'Reaping and sowing. He was consistent.'],
  ],
  [
    ['guzey', 'Science is slowing down. Ideas are getting harder to find.'],
    ['yudhister', 'Or the easy ones are already found.'],
    ['guzey', 'Same thing, measured in researchers per idea.'],
    ['yudhister', 'Then the fix is better abstractions, not more people.'],
    ['guzey', 'Fund the abstraction people, then. Small grants, fast.'],
    ['yudhister', 'And let them be wrong for ten years.'],
  ],
  [
    ['yudhister', 'Science is a functor from the world to papers.'],
    ['guzey', 'A forgetful one. Most of the world gets dropped.'],
    ['yudhister', 'Every forgetful functor has a free one beside it.'],
    ['guzey', 'The free paper. Nobody reads that either.'],
  ],
  [
    ['guzey', 'Why are the best labs always small?'],
    ['yudhister', 'Composition is cheap in small categories.'],
    ['guzey', 'Translate, please.'],
    ['yudhister', 'Fewer people, fewer arrows to keep commuting.'],
    ['guzey', 'Coordination cost. Bell Labs knew that.'],
  ],
  [
    ['yudhister', 'The Yoneda lemma: you are how everything else sees you.'],
    ['guzey', 'That is a terrible argument for peer review.'],
    ['yudhister', "It's a fine argument for reading the citations."],
    ['guzey', "I'd rather read the lab notebook."],
  ],
  [
    ['yudhister', 'Will machines do mathematics soon?'],
    ['guzey', 'They already write the proofs nobody wants to check.'],
    ['yudhister', 'Lean checks them. Nobody has to.'],
    ['guzey', 'Then the bottleneck is taste.'],
    ['yudhister', 'Maybe taste is a universal property too.'],
  ],
]

/** Seconds per character spoken; lines are read at a relaxed talking pace. */
export const PER_CHAR = 0.055
// A line stays up this long after it is spoken, so it can be finished reading.
const LINGER = 1.4
const BETWEEN = 0.5 // pause before the reply
const QUIET = 22 // seconds of silence between conversations: they talk sometimes
const FIRST = 5 // the first conversation starts soon after arriving

interface Slot {
  start: number
  end: number
  speaker: Speaker
  text: string
}

const { slots, period } = (() => {
  const slots: Slot[] = []
  let t = 0
  for (const lines of EXCHANGES) {
    for (const [speaker, text] of lines) {
      const end = t + text.length * PER_CHAR + LINGER
      slots.push({ start: t, end, speaker, text })
      t = end + BETWEEN
    }
    t += QUIET
  }
  return { slots, period: t }
})()

export interface Utterance {
  speaker: Speaker
  text: string
  /** seconds since the line began */
  elapsed: number
  /** a key unique to this line in this cycle */
  id: number
}

/** The line being said at clock time `time` (seconds), if anyone is talking. */
export function utterance(time: number): Utterance | null {
  if (time < FIRST) return null
  const t = (time - FIRST) % period
  const cycle = Math.floor((time - FIRST) / period)
  const i = slots.findIndex((slot) => t >= slot.start && t < slot.end)
  if (i < 0) return null
  const { speaker, text, start } = slots[i]
  return { speaker, text, elapsed: t - start, id: cycle * slots.length + i }
}
