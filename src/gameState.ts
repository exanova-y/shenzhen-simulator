/**
 * What the game is doing, and what just happened in it. One phase at a time,
 * changed only along the arrows in FLOW; and a stream of announcements that
 * anything may listen to (the page, the sound, a future quest or save file)
 * without knowing which store the news came from. Pure: no React, no three.js,
 * no stores, so it runs under test. The page's one game is in gameController.ts.
 */

export type Phase = 'loading' | 'playing' | 'gameover'

// Every legal change of phase. Anything else is refused, so a late "loaded"
// cannot wake a finished game, and a restart cannot skip the load.
const FLOW: Record<Phase, Phase[]> = {
  loading: ['playing'],
  playing: ['gameover'],
  gameover: ['playing'],
}

export type Item = 'gpu' | 'phone'

export interface RailgunBlast {
  kind: 'railgun'
  lead: number
  offset: number
  duration: number
  streetLevel: number
}

export type Announcement =
  | { kind: 'phase'; from: Phase; to: Phase }
  /** something taken: Jensen's card, a pedestrian's phone */
  | { kind: 'stole'; item: Item }
  | { kind: 'sold'; yuan: number }
  | { kind: 'bought'; yuan: number }
  /** the walker told a phone user off */
  | { kind: 'remarked' }
  | RailgunBlast
  /** a phone taken apart into its parts */
  | { kind: 'dismantled' }
  /** the irresponsibility score charged for something, with the words to show */
  | { kind: 'charged'; text: string; points: number }
  /** a fresh start after a game over */
  | { kind: 'restarted' }

export type Kind = Announcement['kind']
type Of<K extends Kind> = Extract<Announcement, { kind: K }>

/** The last announcement worth telling the player in words; `id` rises with each. */
export interface Notice {
  id: number
  text: string
  points: number
}

/**
 * Something done every frame that draws nothing: a rule of the game, a sensor,
 * a regulator. `phases` says when it runs, so a system that should stop at game
 * over says so here and nowhere else. `Frame` is whatever the caller's frame
 * loop hands over (the scene passes three's state); this file does not care.
 */
export interface System<Frame> {
  name: string
  phases: readonly Phase[] | 'always'
  /** `dt` seconds since the last frame, as measured: a system that cannot take a stall caps it. */
  update(frame: Frame, dt: number): void
  /** Called when the system is taken off the loop, to leave nothing stale behind. */
  dispose?(): void
}

export class GameState {
  phase: Phase = 'loading'
  notice: Notice | null = null
  private heard = new Map<Kind, Set<(news: never) => void>>()
  private watchers = new Set<() => void>()

  /** Moves to `to` if FLOW allows it from here. False, changing nothing, otherwise. */
  transition(to: Phase): boolean {
    const from = this.phase
    if (!FLOW[from].includes(to)) return false
    this.phase = to
    this.announce({ kind: 'phase', from, to })
    return true
  }

  /** One frame: each system in order, if the phase is one of its own. */
  run<Frame>(systems: readonly System<Frame>[], frame: Frame, dt: number): void {
    for (const system of systems)
      if (system.phases === 'always' || system.phases.includes(this.phase)) system.update(frame, dt)
  }

  /** Tells every listener for this kind of news, then whoever redraws on any change. */
  announce(news: Announcement): void {
    if (news.kind === 'charged')
      this.notice = { id: (this.notice?.id ?? 0) + 1, text: news.text, points: news.points }
    for (const listener of this.heard.get(news.kind) ?? [])
      (listener as (n: Announcement) => void)(news)
    for (const watcher of this.watchers) watcher()
  }

  /** Listens for one kind of announcement. Returns the way to stop. */
  on<K extends Kind>(kind: K, listener: (news: Of<K>) => void): () => void {
    const set = this.heard.get(kind) ?? new Set()
    this.heard.set(kind, set)
    set.add(listener)
    return () => void set.delete(listener)
  }

  /** For React (useSyncExternalStore): called after any announcement, so `phase` and `notice` are current. */
  subscribe = (watcher: () => void): (() => void) => {
    this.watchers.add(watcher)
    return () => void this.watchers.delete(watcher)
  }
}
