// The named figures' words: Jensen on his boat, Alexey and Yudhister by the lake,
// and what Alexey says back to the walker. Words only; when each is said is in
// street/jensenMonologue.ts, street/dialogue.ts and street/guzeyAudience.ts.
import type { Line } from '../street/timeline.ts'

// Things Jensen Huang has said in keynotes, interviews and commencement speeches,
// close to the words as reported, and one in his spirit.
// Also what he says to whoever took his card (see custody.ts).
const curse = 'I wish upon you ample doses of pain and suffering.'
// What he says straight after it: one card gone, and the company is a month from the end.
const ruin = 'Our company is thirty days from going out of business.'

export const JENSEN = {
  curse,
  ruin,
  quotes: [
    'The more you buy, the more you save.',
    curse,
    ruin,
    'Software is eating the world, but AI is going to eat software.',
    'The iPhone moment of AI has started.',
    'Everyone is a programmer now. You just have to say something to the computer.',
    'Run, don’t walk.',
    'Greatness comes from character, and character is formed out of suffering.',
    // Not his words: a line written for him here, in his keynote manner.
    'My friend, do you have sufficient VRAM?',
  ],
}

/** What Yudhister and Guzey say to each other by the lake: each list is one conversation. */
export const LAKESIDE: Line[][] = [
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

/** What Yudhister says when Alexey faints beside him (street/syncope.ts). */
export const YUDHISTER = { faint: 'Oh dear.' }

/** What the walker can do to Alexey at the crosshair, and what he says back to each. */
export const ALEXEY = {
  greet: {
    label: 'Greet Alexey',
    speech: 'hey!',
    answers: ['Hey! Sit down, we are arguing about science.', 'Hey.', 'Oh hello. Nice day for it.'],
  },
  complain: {
    label: 'Express dissatisfaction',
    speech: `Alexey, I\'m a big fan of your work and have extensively commented on your documents. It was not a light decision to honour you in a civ 7 poster! However, I find the lack of words in our in-person conversation extremely unsettling. I have spent considerable time contemplating the possible origins of this discrepancy. Is it a limitation of the communication medium? Are the human vocal folds insufficiently expressive for the transmission of ideas? Have I unknowingly violated some ordinary convention of interpersonal diplomacy? I would not ordinarily raise such a concern, were it not for the increasingly absurd asymmetry between my extensive familiarity with your written intellectual output and the seventeen syllables we have exchanged in the technomaterial universe. I wish to inquire, with the utmost respect for your intellectual autonomy and any existing constraints on your synthesis of phonemes whether there exists a conceivable future in which we might have a conversation.`,
    answers: ['...', 'all my thoughts are on my website.'],
  },
  firecrackers: {
    label: 'Happy New Year!',
    speech: 'Happy New Year!',
    answers: ['...', 'Happy New Year. I have written about fireworks.', 'That was not in the FAQ.'],
  },
  railgun: {
    label: 'Blast Alexey with a railgun',
    speech: 'FIRE!',
    answers: ['...', 'Ow. That is in the FAQ on my website.', 'I have written about railguns. Please read it first.'],
  },
}
