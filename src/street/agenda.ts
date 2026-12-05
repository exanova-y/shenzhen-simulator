/**
 * What the walker is told to do next, one stage at a time: arrive and find
 * Jensen; having robbed him, find out what a GPU is good for; after the first
 * sale, nothing more is spelled out. The stage is remembered between visits,
 * so each prompt is seen once. A store read by the page's banner, moved on by
 * the game controller as it hears of a theft or a sale. No React.
 */
import { STAKE } from './jensenAwareness.ts'
import { browserStore, Nonvolatile, type Store } from './nonvolatile.ts'
import { fill, PROMPTS as TEXT } from './prompts.ts'

// One entry per stage, in order: edit the words in prompts.json.
export const PROMPTS = TEXT.objectives.map(({ lines }) =>
  lines.map((line) => fill(line, { stake: STAKE })),
)

export class Agenda {
  /** index into PROMPTS; past the end, nothing to say */
  stage: number
  private memory: Nonvolatile
  private listeners = new Set<() => void>()

  constructor(store: Store | null = null) {
    this.memory = new Nonvolatile('agenda', store)
    this.stage = this.memory.read(0)
  }

  /** The lines to show now, or null once the walker is on their own. */
  get prompt(): string[] | null {
    return PROMPTS[this.stage] ?? null
  }

  /** Back to the welcome, for a fresh start. */
  restart(): void {
    this.set(0)
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /** The walker has got as far as `stage`. Stages only move forward, except by restart. */
  reach(stage: number): void {
    if (stage > this.stage) this.set(stage)
  }

  private set(stage: number): void {
    this.stage = stage
    this.memory.write(stage)
    for (const listener of this.listeners) listener()
  }
}

/** The one walker's agenda: a module value, like the pockets. */
export const agenda = new Agenda(browserStore)
