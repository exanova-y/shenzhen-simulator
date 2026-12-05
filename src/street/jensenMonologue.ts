// What Jensen says from the bow of his boat, and when: things Jensen Huang
// has said in keynotes, interviews and commencement speeches, close to the
// words as reported, and one in his spirit. One quote at a time, with a pause between.
import { timeline, type Line } from './timeline.ts'

// Also what he says to whoever took his card (see custody.ts).
export const CURSE = 'I wish upon you ample doses of pain and suffering.'
// What he says straight after it: one card gone, and the company is a month from the end.
export const RUIN = 'Our company is thirty days from going out of business.'

export const QUOTES: string[] = [
  'The more you buy, the more you save.',
  CURSE,
  RUIN,
  'Software is eating the world, but AI is going to eat software.',
  'The iPhone moment of AI has started.',
  'Everyone is a programmer now. You just have to say something to the computer.',
  'Run, don’t walk.',
  'Greatness comes from character, and character is formed out of suffering.',
  // Not his words: a line written for him here, in his keynote manner.
  'My friend, do you have sufficient VRAM?',
]

export const QUIET = 12 // seconds between quotes

/** The quote Jensen is saying at clock time `time` (seconds), if any. */
export const remark = timeline(
  QUOTES.map((text): Line[] => [['jensen', text]]),
  { quiet: QUIET, first: 3 }, // 3 s: offset from the lake, so the two do not keep starting together
)
