/**
 * Telling someone glued to their phone to stop scrolling, and what they say
 * back. Walk within reach of a phone user and the remark is offered; say it and
 * they answer one of four ways, each worth points on the walker's ledger. A
 * store like the ledger: the frame loop surveys, the page offers and shows the
 * outcome, the crowd draws the answer. No three.js.
 */
import { ledger } from './conduct.ts'
import type { Point } from './types.ts'

export const REMARK = 'Stop scrolling your phone!'
export const REACH = 2.5 // metres: near enough to be heard without raising your voice
export const COOLDOWN = 45 // s before the same person can be told again
const DELAY = 0.6 // s before the answer: the time it takes to look up from the screen
const LINE = 2.8 // s each line of an answer stays up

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

/** Someone the remark could be made to: where they stand, and whether they are on their phone. */
export interface Bystander {
  position: Point
  phone: boolean
}

export class Retort {
  /** the person in reach who would be told, or null */
  candidate: number | null = null
  /** the last answer, for the page to show */
  last: Exchange | null = null
  private exchanges = new Map<number, Exchange>()
  private now = 0
  private listeners = new Set<() => void>()
  private award: (points: number) => void

  constructor(award: (points: number) => void) {
    this.award = award
  }

  /** Each frame: who is in reach of `here` (null when not walking among people) at clock `now`. */
  survey(people: Bystander[], here: Point | null, now: number): void {
    this.now = now
    let best: number | null = null
    let nearest = REACH
    if (here)
      people.forEach(({ position, phone }, i) => {
        const told = this.exchanges.get(i)
        if (!phone || (told && now - told.at < COOLDOWN)) return
        const distance = Math.hypot(position[0] - here[0], position[1] - here[1])
        if (distance <= nearest) [best, nearest] = [i, distance]
      })
    if (best !== this.candidate) {
      this.candidate = best
      this.notify()
    }
  }

  /** Makes the remark to the candidate; `random` picks the answer. Null if nobody is in reach. */
  speak(random: () => number = Math.random): Exchange | null {
    const person = this.candidate
    if (person === null) return null
    const reply = REPLIES[Math.floor(random() * REPLIES.length) % REPLIES.length]
    const { takes, points } = ANSWERS[reply]
    const lines = takes[Math.floor(random() * takes.length) % takes.length]
    const exchange = { person, reply, at: this.now, lines }
    this.exchanges.set(person, exchange)
    this.last = exchange
    this.candidate = null
    this.award(points)
    this.notify()
    return exchange
  }

  /** What `person` is saying back at clock `now`, or null. */
  line(person: number, now: number): string | null {
    const exchange = this.exchanges.get(person)
    if (!exchange) return null
    const k = Math.floor((now - exchange.at - DELAY) / LINE)
    return k >= 0 && k < exchange.lines.length ? exchange.lines[k] : null
  }

  /** Clock time until which `person` looks at the walker: all but those who ignore them. */
  attention(person: number): number {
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
export const retort = new Retort((points) => ledger.award(points))
