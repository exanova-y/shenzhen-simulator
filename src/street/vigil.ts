/**
 * What a rooftop security guard does on shift, as a Markov chain. No three.js.
 *
 * Three postures, each held for a dwell and then redrawn from its row of the
 * transition matrix. Every row is ⅓ ⅓ ⅓: the next posture does not depend on
 * the last, so the chain is memoryless in the strongest sense and its
 * stationary distribution is uniform. A call is the exception to the timing:
 * nobody hangs up mid-sentence, so it lasts until its last line, however long.
 */
import { length, type Talk } from './watercooler.ts'
// The songbook is plain data (no Web Audio), so the street may count it.
import { choose, SONGBOOK } from '../acoustics/songbook.ts'

export const POSTURES = ['smoke', 'tiktok', 'call'] as const
export type Posture = (typeof POSTURES)[number]

/** Seconds between draws. Short enough that a walker who waits sees a change. */
export const DWELL = 20

/** Rows: from; entries: probability of each next posture. */
export const VIGIL: Record<Posture, Record<Posture, number>> = {
  smoke: { smoke: 1 / 3, tiktok: 1 / 3, call: 1 / 3 },
  tiktok: { smoke: 1 / 3, tiktok: 1 / 3, call: 1 / 3 },
  call: { smoke: 1 / 3, tiktok: 1 / 3, call: 1 / 3 },
}

/** The next posture from `from`, given a uniform draw `u` in [0, 1). */
export function next(from: Posture, u: number): Posture {
  let sum = 0
  for (const to of POSTURES) {
    sum += VIGIL[from][to]
    if (u < sum) return to
  }
  // Only reached through rounding with u close to 1.
  return POSTURES[POSTURES.length - 1]
}

/** π = πP by power iteration, in POSTURES order. */
export function stationary(steps = 200): number[] {
  let pi = POSTURES.map(() => 1 / POSTURES.length)
  for (let k = 0; k < steps; k++)
    pi = POSTURES.map((to) => POSTURES.reduce((sum, from, i) => sum + pi[i] * VIGIL[from][to], 0))
  return pi
}

// One side of a guard's call: the boss, home, a delivery. Pauses between lines are the far end.
const CALLS: string[][] = [
  ['队长，楼顶一切正常。', '没人，就几个收破烂的。', '好，收到。'],
  ['妈，我挺好的。', '深圳热死了。', '过年肯定回去。'],
  ['外卖到了吗？', '放门卫室就行。', '好嘞，谢谢。'],
  ['Hello? Delivery?', 'The roof. No, the ROOF.', 'Leave it with the guard downstairs.'],
  ['喂？刚才有人从楼顶滑下去了。', '对，滑索。', '不归我们管吧？'],
]

export interface Sentry {
  posture: Posture
  /** seconds since the posture began */
  clock: number
  /** while on a call, what is said */
  talk: Talk | null
  /** while on TikTok, which songs the next clips play, by index into the pop library */
  songs: number[]
  /** counts postures begun, so a new stint of the same posture is told from the last */
  stint: number
}

function begin(s: Sentry, posture: Posture, random: () => number) {
  s.posture = posture
  s.clock = 0
  s.talk = posture === 'call' ? { lines: pick(CALLS, random()), call: true } : null
  s.songs = posture === 'tiktok' ? Array.from({ length: FEED.clips }, () => choose(random())) : []
  s.stint++
}

const pick = <T>(list: T[], u: number) => list[Math.floor(u * list.length)]

/** `count` guards, started at random postures and part-way through them, so they do not change in step. */
export function sentries(count: number, random: () => number): Sentry[] {
  return Array.from({ length: count }, () => {
    const s: Sentry = { posture: 'smoke', clock: 0, talk: null, songs: [], stint: 0 }
    begin(s, next('smoke', random()), random)
    s.clock = random() * DWELL
    return s
  })
}

/** Advances every guard by dt; a dwell that has run out (or a call that has ended) draws again. */
export function watch(staff: Sentry[], dt: number, random: () => number): void {
  for (const s of staff) {
    s.clock += dt
    const due = s.talk ? Math.max(DWELL, length(s.talk)) : DWELL
    if (s.clock >= due) begin(s, next(s.posture, random()), random)
  }
}

/** Songs in the pop library (acoustics/songbook.ts), drawn by weight for each clip (`choose`). */
export const SONGS = SONGBOOK.length
/**
 * A TikTok stint: three clips of five seconds, a swipe of a second and a half
 * between them, then nothing until the posture changes. Three clips and two
 * swipes take 18 s, inside one dwell, so the feed always finishes.
 */
export const FEED = { clips: 3, length: 5, swipe: 1.5 }

/** The clip a guard on TikTok is playing now, and how far into it; null between clips or off TikTok. */
export function feed(s: Sentry): { clip: number; song: number; offset: number } | null {
  if (s.posture !== 'tiktok') return null
  const period = FEED.length + FEED.swipe
  const clip = Math.floor(s.clock / period)
  const offset = s.clock - clip * period
  if (clip >= FEED.clips || offset >= FEED.length) return null
  return { clip, song: s.songs[clip], offset }
}
