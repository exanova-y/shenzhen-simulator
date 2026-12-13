/** Which recorded one-shots the mixer's bank loads, and how each surface or event plays them. */
import type { Material } from '../physics/relief.ts'
import type { Shot } from './bank.ts'
import { LINES, slug } from '../street/dubbing.ts'
import { VOCALIZATIONS } from '../street/octobotVoice.ts'

// Relative to where the app is served, which is not always the site's root.
const served = (file: string) => `${import.meta.env.BASE_URL}sounds/${file}`
const takes = (name: string, count: number) =>
  Array.from({ length: count }, (_, i) => served(`${name}-${i + 1}.wav`))

export const BLAST: Shot = { gain: 0.42, spread: 0, replace: true }
export const CLIPS = {
  step: takes('step', 4),
  grass: takes('grass', 4),
  bush: takes('bush', 4),
  splash: takes('splash', 4),
  explosion: [served('explosion-5-15.mp3')],
  // The walker's own "Stop scrolling your phone!", synthesised by scripts/voice.ts.
  remark: [served('stop-scrolling.mp3')],
}

/** The voiced walker's lines, one clip each, keyed by slug; recorded by scripts/viraj.ts. */
export const SPOKEN: Record<string, string[]> = Object.fromEntries([
  ...LINES.map((line) => [`viraj:${slug(line)}`, [served(`viraj/${slug(line)}.mp3`)]]),
  // The octobots' chirps, recorded by scripts/octovoice.ts.
  ...Object.values(VOCALIZATIONS).map(({ file }) => [
    `octobot:${file}`,
    [served(`octobot/${file}.mp3`)],
  ]),
])

/**
 * Which recording each surface plays. Hard ground is the pavement step, slowed
 * a little for duller surfaces; a planter lawn is a step on grass; hedge tops
 * and tree crowns are a push through bushes. Planks and bamboo have no recording and
 * are synthesised (footstep.ts), never borrowing the pavement take.
 */
export const RECORDED: Partial<Record<Material, Shot & { clip: keyof typeof CLIPS }>> = {
  stone: { clip: 'step', gain: 0.55 },
  concrete: { clip: 'step', gain: 0.5, rate: 0.9 },
  asphalt: { clip: 'step', gain: 0.45, rate: 0.8 },
  grass: { clip: 'grass', gain: 0.5 },
  foliage: { clip: 'bush', gain: 0.55 },
}
// A wading stride: one quick slosh, cut short so strides do not pile up.
export const WADE: Shot = { gain: 0.3, rate: 1.1, limit: 0.5 }
// The walker's own voice, right at the ear; the bank's ±6 % speed nudge passes as a change of tone.
export const VOICE: Shot = { gain: 0.9 }
// A passer-by's speech falls off as a point source does: full level within NEAR metres,
// not played past HEARD, where the street drowns it.
export const NEAR = 2
export const HEARD = 20
