/**
 * What executives say on the roof: small talk between two colleagues, or one
 * side of a phone call. No three.js.
 */
import { PER_CHAR } from './timeline.ts'

const OPENERS: [string, string][] = [
  ['Living the dream?', 'Just about. Busy week?'],
  ['Hey! Just landed?', 'Literally. That wind, though.'],
  ['吃了吗？', '还没呢，等会儿去食堂。'],
  ['Long time no see!', 'I know! We keep missing each other.'],
  ['辛苦了！', '哪里哪里，你也辛苦了。'],
]

// Watercooler topics: a question, an answer, and a reply.
const TOPICS: string[][] = [
  ["Can't wait for the weekend.", 'Any plans?', 'Sleeping. Then dim sum.'],
  ['Did you see the numbers this quarter?', "Let's take that offline.", 'Fair. Very fair.'],
  [
    'The new coffee machine on 30 is broken again.',
    'Per my last email: bring a flask.',
    'Ha. Noted.',
  ],
  ['Typhoon signal tomorrow, apparently.', 'Work from home?', 'Work from home.'],
  ['Have you tried the canteen hotpot?', 'Every Thursday.', 'Same. Thursdays are sacred.'],
  ['Is it Friday yet?', 'Feels like Monday.', 'It is Wednesday.'],
  ['That boat on the lake is full of GPUs.', 'The more you buy, the more you save.', 'Stop.'],
  ['Team offsite next month?', "Let's circle back on that.", 'So, no.'],
  ['The metro was packed again.', "That's why I zipline.", 'Fair point.'],
]

// Opened by the second speaker, the one who was walked over to.
const CLOSERS: [string, string][] = [
  ['Thanks for coming by!', 'Of course. Swing by the office sometime!'],
  ['Anyway, back to it.', 'Same time next week?'],
  ['改天来我办公室坐坐！', '好啊，周末愉快！'],
  ['Let me know if you need anything.', 'Thanks, you too!'],
]

// One side of a call: the caller talks, pauses to listen, talks again.
const CALLS: string[][] = [
  [
    'Hey, can you hear me? I’m on the roof.',
    'Sorry, the wind. Say again?',
    'Great. Let’s circle back after lunch.',
  ],
  ['喂？听得到吗？', '我刚到楼顶。', '好的，等会儿见。'],
  ['Just touching base.', 'Can we push it to Monday?', 'Perfect. Can’t wait for the weekend.'],
  ['Hi! Just landed. Literally.', 'No, the zipline.', 'I’ll swing by your desk in five.'],
  ['Quick one: did you get my email?', 'The one with the deck.', 'Thanks for jumping on this!'],
]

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
