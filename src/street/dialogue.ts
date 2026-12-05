// What Yudhister and Guzey say to each other by the lake, and when.
import { taken } from './diction.ts'
import { timeline, type Line } from './timeline.ts'

export const EXCHANGES: Line[][] = [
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

/** The line being said by the lake at clock time `time` (seconds), if anyone is talking. */
export const utterance = timeline(EXCHANGES, {
  quiet: 22, // seconds of silence between conversations: they talk sometimes
  first: 5, // the first conversation starts soon after arriving
  // A recorded line holds the floor until its take has played out.
  spoken: ([speaker, text]) => (speaker === 'jensen' ? undefined : taken(speaker, text)),
})
