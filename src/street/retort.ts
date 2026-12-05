/**
 * Telling someone glued to their phone to stop scrolling, and what they say
 * back; or taking the phone. Put the crosshair on a phone user within reach and
 * both are offered. Told, a reader answers one of four ways, each worth points
 * on the walker's ledger; robbed, anyone cries out and the phone is pocketed. A
 * store like the ledger: the frame loop surveys, the page offers and shows the
 * outcome, the crowd draws the answer. No three.js.
 */
import { boresight, type Sight, type Vector } from '../physics/boresight.ts'
import { ledger } from './irresponsibilityScore.ts'
import { custody } from './jensenAwareness.ts'
import type { Point } from './types.ts'

export const REMARK = 'Stop scrolling your phone!'
export const REACH = 3 // metres along the sight line: heard without raising your voice
export const COOLDOWN = 45 // s before the same person can be told again
const DELAY = 0.6 // s before the answer: the time it takes to look up from the screen
const LINE = 2.8 // s each line of an answer stays up
const CRY = '!!' // what someone robbed of their phone says, in any language

export type Reply = 'anger' | 'ignore' | 'chat' | 'stare'

interface Answer {
  points: number
  /** said in turn over the person's head; each list is one way of saying it */
  takes: string[][]
}

// The four answers, equally likely. Shenzhen answers in both languages.
export const ANSWERS: Record<Reply, Answer> = {
  anger: {
    points: -5,
    takes: [['Mind your own business!'], ['关你什么事？'], ['Who asked you?!'], ['神经病啊！']],
  },
  ignore: { points: 0, takes: [[]] },
  chat: {
    points: 3,
    takes: [
      ['Hahaha okay, fair', 'Where are you headed?', 'Try the noodles behind 赛格, honestly'],
      ['哈哈哈 你说得对', '你也来逛华强北？', '三楼的手机壳很便宜'],
      ['lol busted', 'You here for parts too?', 'Everything is cheaper on the fourth floor'],
    ],
  },
  stare: { points: -1, takes: [['…'], ['……'], ['?']] },
}
const REPLIES = Object.keys(ANSWERS) as Reply[]

export interface Exchange {
  /** which person, by index in the crowd */
  person: number
  reply: Reply
  /** clock time the remark was made */
  at: number
  lines: string[]
}

/** Someone the remark could be made to: where they stand, how tall, and whether on their phone. */
export interface Bystander {
  position: Point
  height: number
  /** on their phone, and how: only a reader is told to stop scrolling */
  phone?: 'reading' | 'call'
}

const SHOULDERS = 0.35 // metres from a figure's axis: wide enough to aim at a cutout

export class Retort {
  /** the phone user under the crosshair within reach, or null */
  candidate: number | null = null
  /** whether the candidate can be told to stop scrolling: a reader, not told just now */
  remarkable = false
  /** the last answer, for the page to show */
  last: Exchange | null = null
  private exchanges = new Map<number, Exchange>()
  // Person → clock time their phone was taken.
  private thefts = new Map<number, number>()
  private now = 0
  private listeners = new Set<() => void>()
  private award: (points: number) => void
  private robbed: () => void

  /** `award` scores each answer; `robbed` is told of each phone taken. */
  constructor(award: (points: number) => void, robbed: () => void = () => {}) {
    this.award = award
    this.robbed = robbed
  }

  /**
   * Each frame: which phone user the crosshair is on, within reach (`sight` is
   * null when not walking among people), at clock `now`. The nearest along the
   * line of sight wins, so someone behind is not told past the one in front.
   */
  survey(people: Bystander[], sight: Sight | null, now: number): void {
    this.now = now
    let best: number | null = null
    let nearest = REACH
    if (sight)
      people.forEach(({ position, height, phone }, i) => {
        if (!phone || this.thefts.has(i)) return
        const feet: Vector = [position[0], position[1], 0]
        const range = boresight(sight, { feet, height, radius: SHOULDERS })
        if (range <= nearest) [best, nearest] = [i, range]
      })
    const told = best === null ? undefined : this.exchanges.get(best)
    const remarkable =
      best !== null && people[best].phone === 'reading' && !(told && now - told.at < COOLDOWN)
    if (best !== this.candidate || remarkable !== this.remarkable) {
      this.candidate = best
      this.remarkable = remarkable
      this.notify()
    }
  }

  /** Makes the remark to the candidate; `random` picks the answer. Null if nobody is in reach. */
  speak(random: () => number = Math.random): Exchange | null {
    const person = this.candidate
    if (person === null || !this.remarkable) return null
    const reply = REPLIES[Math.floor(random() * REPLIES.length) % REPLIES.length]
    const { takes, points } = ANSWERS[reply]
    const lines = takes[Math.floor(random() * takes.length) % takes.length]
    const exchange = { person, reply, at: this.now, lines }
    this.exchanges.set(person, exchange)
    this.last = exchange
    this.remarkable = false
    this.award(points)
    this.notify()
    return exchange
  }

  /** Takes the candidate's phone. False if nobody is under the crosshair. */
  snatch(): boolean {
    const person = this.candidate
    if (person === null) return false
    this.thefts.set(person, this.now)
    this.candidate = null
    this.remarkable = false
    this.robbed()
    this.notify()
    return true
  }

  /** How many phones have been taken: a number that changes with each, for the crowd to redraw on. */
  get robberies(): number {
    return this.thefts.size
  }

  /** Whether `person`'s phone has been taken: they no longer hold one. */
  bereft(person: number): boolean {
    return this.thefts.has(person)
  }

  /** What `person` is saying back at clock `now`, or null. */
  line(person: number, now: number): string | null {
    const theft = this.thefts.get(person)
    if (theft !== undefined && now - theft < LINE) return CRY
    const exchange = this.exchanges.get(person)
    if (!exchange) return null
    const k = Math.floor((now - exchange.at - DELAY) / LINE)
    return k >= 0 && k < exchange.lines.length ? exchange.lines[k] : null
  }

  /** Clock time until which `person` looks at the walker: all but those who ignore them. */
  attention(person: number): number {
    const theft = this.thefts.get(person)
    if (theft !== undefined && this.now - theft < LINE) return theft + LINE
    const exchange = this.exchanges.get(person)
    if (!exchange || exchange.reply === 'ignore') return -Infinity
    return exchange.at + DELAY + LINE * Math.max(1, exchange.lines.length)
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private notify(): void {
    for (const listener of this.listeners) listener()
  }
}

/** The one walker's remarks: a module value, like the ledger it scores on. */
export const retort = new Retort(
  (points) => ledger.award(points),
  () => {
    ledger.snatched()
    custody.pocket('phone')
  },
)
