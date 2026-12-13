/**
 * An audience with Alexey Guzey on his lakeside seat: with the crosshair on him
 * within reach, the walker can greet him, tell him off, or take the book from
 * his hand. Each gets a line back in his speech bubble and a mark on the
 * walker's ledger; the book goes in the pocket and leaves his hand. A store
 * like retort.ts: the frame loop surveys, the page offers, the bubble reads
 * `line`. No three.js.
 */
import { boresight, type Sight, type Vector } from '../physics/boresight.ts'
import { ledger } from './irresponsibilityScore.ts'
import { inPeopleLod2 } from '../physics/peopleLod.ts'
import { PER_CHAR, type Utterance } from './timeline.ts'
import { ALEXEY, YUDHISTER } from '../speeches.ts'
import { taken } from './diction.ts'
import { SYNCOPE, syncope } from './syncope.ts'
import * as crackers from '../physics/firecrackerImpulse.ts'
import * as rail from '../physics/railgunImpulse.ts'

export type Gesture = 'greet' | 'complain' | 'firecrackers' | 'railgun'

// Seated, he is shorter than a standing figure and wider across the knees.
const SEATED = { height: 1.3, radius: 0.45 }
const DELAY = 3 // s of silence by the lake after the walker finishes, before he answers
const LINGER = 1.6 // s an answer stays up after it has been read out
const WAIT = {
  greet: DELAY,
  complain: SYNCOPE.answer,
  firecrackers: crackers.recovery(),
  railgun: rail.recovery(),
}
const COOLDOWN = 20 // s before he can be greeted or told off again

// Points as ledger.award takes them: good is positive.
const POINTS: Record<Gesture, number> = { greet: 2, complain: -3, firecrackers: -10, railgun: -10 }
/** Each gesture's label and answers (speeches/protagonists.ts) with what it scores. */
export const GESTURES = Object.fromEntries(
  Object.entries(POINTS).map(([gesture, points]) => [
    gesture,
    { ...ALEXEY[gesture as Gesture], points },
  ]),
) as Record<Gesture, { label: string; speech: string; points: number; answers: string[] }>
/** Seconds the walker takes to say `speech`: its recorded take, else its reading time. */
export const saying = (speech: string) => taken('walker', speech) ?? speech.length * PER_CHAR

export class Audience {
  /** whether the crosshair is on him within reach */
  aimed = false
  /** whether the gestures are offered: aimed at, or in view near enough to be drawn in full */
  near = false
  /** what the walker last said to him, for the sound to play; `id` rises with each */
  speech: { text: string; id: number; at: number } | null = null
  /** The seat in the original street, before wrapping. */
  feet: Vector | null = null
  // His answer, and the clock time he starts to say it.
  private reply: { text: string; at: number; id: number } | null = null
  // Clock time he faints: the end of the walker's complaint.
  private fainted: number | null = null
  // What throws him in the air and the clock time it starts: the firecrackers landing at his
  // feet as the walker finishes speaking, or the beam striking him after the charge.
  private thrown: { by: 'firecrackers' | 'railgun'; at: number } | null = null
  private airborne = rail.impulse
  private watching = false
  private aim = 0
  private now = 0
  private listeners = new Set<() => void>()

  /** Survey the nearest copy but remember the seat in the original street for Yudhister. */
  survey(feet: Vector, sight: Sight | null, now: number, seen = false, home = feet): void {
    const [menu, aimed] = [this.menu, this.aimed]
    this.now = now
    if (sight) this.aim = Math.atan2(sight.look[1], sight.look[0])
    // Keep the original seat even when the player sees a wrapped copy.
    this.feet = home
    const body = { feet, ...SEATED }
    const close = sight !== null && inPeopleLod2(sight, body)
    this.aimed = close && Number.isFinite(boresight(sight, body))
    this.watching =
      !!sight &&
      seen &&
      Math.hypot(sight.eye[0] - feet[0], sight.eye[1] - feet[1]) <= rail.RAILGUN.viewDistance + 0.1
    this.near = close && (this.aimed || seen)
    // Also catches the cooldown running out while he is in view.
    if (this.menu !== menu || this.aimed !== aimed) this.notify()
  }

  /** The offered gestures as one string: a snapshot that changes only when the offer does. */
  get menu(): string {
    return this.offered.join()
  }

  /** The gestures open to the walker now: none out of reach, nor while he is still answering. */
  get offered(): Gesture[] {
    const busy = this.reply && this.now - this.reply.at < COOLDOWN
    if (!busy) return this.near ? ['greet', 'complain', 'firecrackers', 'railgun'] : []
    const t = this.beamTime(this.now) ?? -1
    return t >= 0 && (this.near || (this.watching && t < rail.airtime())) ? ['railgun'] : []
  }

  /** Makes the gesture; `random` picks his answer. False if it is not on offer. */
  act(gesture: Gesture, random: () => number = Math.random): boolean {
    if (!this.offered.includes(gesture)) return false
    const { answers, points, speech } = GESTURES[gesture]
    this.speech = { text: speech, id: (this.speech?.id ?? 0) + 1, at: this.now }
    if (points) ledger.award(points)
    const text = answers[Math.floor(random() * answers.length) % answers.length]
    // He answers after a silence once the walker has finished; the complaint makes him faint first,
    // the firecrackers or the railgun throw him in the air.
    const end = this.now + saying(speech)
    this.fainted = gesture === 'complain' ? end : null
    const thrower = gesture === 'firecrackers' || gesture === 'railgun'
    // Soundscape starts the clip at the end of the line. The beam and reaction share this cue.
    const repeat = gesture === 'railgun' && this.menu === 'railgun'
    if (gesture === 'railgun')
      this.airborne = rail.flight(this.aim, random, repeat ? this.flung(this.now) : undefined)
    const impact = repeat ? this.now : end + (gesture === 'railgun' ? rail.RAILGUN.charge : 0)
    this.thrown = thrower ? { by: gesture, at: impact } : null
    const at = impact + WAIT[gesture]
    this.reply = { text, at, id: (this.reply?.id ?? 0) + 1 }
    this.notify()
    return true
  }

  /** His answer at clock `time`, laid out like a scripted line, or null once it has been read. */
  line(time: number): Utterance | null {
    if (!this.reply) return null
    const elapsed = time - this.reply.at
    if (elapsed < 0 || elapsed > this.reply.text.length * PER_CHAR + LINGER) return null
    // Ids clear of the lakeside script's, so the bubble redraws for each answer.
    return { speaker: 'guzey', text: this.reply.text, elapsed, id: -this.reply.id }
  }

  /**
   * Whether he is taken aback at clock `time`: from the walker's first word until
   * he answers. The lakeside talk stops and his eyes go wide (voice.ts, Guzey.tsx).
   */
  hushed(time: number): boolean {
    return !!this.speech && !!this.reply && time >= this.speech.at && time < this.reply.at
  }

  /** Clock time until which he looks at the walker: while he answers. */
  get attention(): number {
    if (!this.reply) return -Infinity
    return this.reply.at + this.reply.text.length * PER_CHAR + LINGER
  }

  /** Which book he holds: Gaidar's Гибель империи, always, now the railgun has the book's place. */
  book(_time: number): 'first' | 'next' | null {
    return 'first'
  }

  /** Yudhister's "Oh dear." as Alexey goes over, laid out like a scripted line, or null. */
  aside(time: number): Utterance | null {
    if (this.fainted === null) return null
    const text = YUDHISTER.faint
    const elapsed = time - this.fainted - SYNCOPE.oh
    const length = taken('yudhister', text) ?? text.length * PER_CHAR
    if (elapsed < 0 || elapsed > length + LINGER) return null
    return { speaker: 'yudhister', text, elapsed, id: -1e6 - (this.reply?.id ?? 0) }
  }

  /** How far over Alexey is at clock `time` (syncope.ts); zero unless fainting. */
  swoon(time: number) {
    return this.fainted === null ? { over: 0 } : syncope(time - this.fainted)
  }

  /** Where the firecrackers or the railgun have thrown him at clock `time`; at rest unless thrown. */
  flung(time: number): rail.Pose {
    if (!this.thrown) return rail.impulse(-1)
    const t = time - this.thrown.at
    if (this.thrown.by === 'railgun') return this.airborne(t)
    return { east: 0, north: 0, ...crackers.impulse(t) }
  }

  /** Seconds since the firecrackers landed at his feet, at clock `time`; null if none were thrown. */
  fuse(time: number): number | null {
    return this.thrown?.by === 'firecrackers' ? time - this.thrown.at : null
  }

  /** Signed seconds from the beam hit. Negative during the charge, null for other gestures. */
  beamTime(time: number): number | null {
    return this.thrown?.by === 'railgun' ? time - this.thrown.at : null
  }

  /** Whether the rail's trail is lit at clock `time`: just after the shot. */
  firing(time: number): boolean {
    const t = this.beamTime(time)
    return t !== null && t >= 0 && t < rail.RAILGUN.beam
  }
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
  private notify(): void {
    for (const listener of this.listeners) listener()
  }
}

/** The one Alexey: a module value, like the ledger his answers score on. */
export const audience = new Audience()
