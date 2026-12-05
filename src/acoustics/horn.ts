/**
 * A scooter's horn, pressed in one of five rhythms (`klaxon.ts`): a double tap,
 * one long lean, an irritated run of jabs, beep-beep-BEEEP, or the "shave and a
 * haircut" knock. The takes are three recorded car horns, each stretched to a
 * steady 2 s tone so any press can be cut from it; one horn per scooter honk,
 * nudged in pitch. Silent until loaded.
 */
import { presses, rhythm } from './klaxon.ts'

const TAKES = 3
const URLS = Array.from(
  { length: TAKES },
  (_, i) => `${import.meta.env.BASE_URL}sounds/horn-${i + 1}.wav`,
)
const PEAK = 0.9 // linear gain within NEAR; the takes peak near −3 dBFS, means matched within 0.5 dB
// Metres. Closer than this, no louder. A horn is meant to carry: at the 14 m a rider
// first warns from, it still plays at about half its peak.
const NEAR = 8
const ATTACK = 0.008 // seconds: fast, but not a click
const RELEASE = 0.03
const SPREAD = 0.04 // ±4 % pitch: a different scooter of the same make

// One set of takes per audio context, fetched on its first honk or `prime`.
const loaded = new WeakMap<BaseAudioContext, AudioBuffer[]>()

/** Starts fetching the horns for `context`, so the first honk is not lost to loading. */
export function prime(context: BaseAudioContext): AudioBuffer[] {
  let takes = loaded.get(context)
  if (!takes) {
    const list: AudioBuffer[] = []
    loaded.set(context, list)
    for (const url of URLS) {
      fetch(url)
        .then((response) => response.arrayBuffer())
        .then((bytes) => context.decodeAudioData(bytes))
        .then((buffer) => void list.push(buffer))
        // A missing take leaves fewer horns, not a broken street.
        .catch((error) => console.warn(`sound ${url} did not load`, error))
    }
    takes = list
  }
  return takes
}

/** One honk into `out` in a random rhythm, quieter the further off the scooter is. */
export function honk(context: BaseAudioContext, out: AudioNode, distance: number): void {
  const takes = prime(context)
  if (!takes.length) return
  const take = takes[Math.floor(Math.random() * takes.length)]
  const rate = 1 + (Math.random() * 2 - 1) * SPREAD
  const level = context.createGain()
  level.gain.value = PEAK * Math.min(1, NEAR / Math.max(distance, 0.1))
  level.connect(out)
  const start = context.currentTime + 0.01
  for (const { at, hold } of presses(rhythm(Math.random), Math.random)) {
    const length = Math.min(hold, take.duration / rate)
    const t = start + at
    const source = context.createBufferSource()
    source.buffer = take
    source.playbackRate.value = rate
    const press = context.createGain()
    press.gain.setValueAtTime(0, t)
    press.gain.linearRampToValueAtTime(1, t + ATTACK)
    press.gain.setValueAtTime(1, t + Math.max(ATTACK, length - RELEASE))
    press.gain.linearRampToValueAtTime(0, t + length)
    source.connect(press).connect(level)
    source.start(t)
    source.stop(t + length + 0.01)
  }
}
