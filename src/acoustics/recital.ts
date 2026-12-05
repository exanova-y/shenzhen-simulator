/**
 * What the flautist plays and how it is heard: a recorded dizi cover of the Butterfly Lovers
 * theme (梁祝), round after round with a rest between. Pure, so it runs under node:test.
 */
import type { Source } from './airtime.ts'

export const RECORDING = 'butterfly-lovers.mp3' // under public/sounds
export const REST = 8 // seconds between rounds: he lowers the flute, wipes it, nods to a passer-by
// An unamplified flute on a busy street: full within 3 m, gone by 45 m, under a store speaker.
export const FLUTE: Source = { height: 1, peak: 0.5, near: 3, reach: 45 }

/**
 * Seconds into the recording at `time` seconds of sound, or null while he rests. Every round
 * is the recording then REST of quiet, so arriving mid-tune hears it from where he has got to.
 */
export function playing(time: number, length: number): number | null {
  if (time < 0) return null
  const into = time % (length + REST)
  return into < length ? into : null
}
