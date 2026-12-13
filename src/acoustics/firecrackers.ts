/**
 * A string of firecrackers, synthesised: a fizzing fuse, then each cracker a sharp crack (a few
 * milliseconds of band-passed noise) on a small thump, at the very times the picture pops them
 * (POPS, firecrackerImpulse.ts), and the last a big bang with a rumble after. Original synthesis:
 * no recording, no licence, nothing to download.
 */
import { FIRECRACKERS, POPS } from '../physics/firecrackerImpulse.ts'

const CRACK = { hold: 0.03, level: 0.55, band: [1800, 4200] } // s, gain, Hz: one cracker
const THUMP = { from: 220, to: 60, hold: 0.07, level: 0.35 } // the little body under each crack
const BANG = { hold: 1.6, level: 0.7, open: 6000, shut: 160 } // the last: noise closing to a rumble
const FIZZ = { level: 0.05, cut: 5000 } // the fuse burning, from the throw to the first pop

function whiteNoise(c: BaseAudioContext, seconds: number): AudioBuffer {
  const buffer = c.createBuffer(1, Math.ceil(seconds * c.sampleRate), c.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return buffer
}

/** `noise` from `at` for `hold` s through `filter`, its gain falling from `level`. */
function burst(
  c: BaseAudioContext,
  out: AudioNode,
  noise: AudioBuffer,
  at: number,
  hold: number,
  level: number,
  filter: BiquadFilterNode,
) {
  const src = c.createBufferSource()
  const amp = c.createGain()
  src.buffer = noise
  amp.gain.setValueAtTime(level, at)
  amp.gain.exponentialRampToValueAtTime(0.001, at + hold)
  src.connect(filter).connect(amp).connect(out)
  src.start(at, Math.random() * (noise.duration - hold - 0.01), hold + 0.01)
}

function thump(c: BaseAudioContext, out: AudioNode, at: number, scale: number) {
  const osc = c.createOscillator()
  const amp = c.createGain()
  osc.frequency.setValueAtTime(THUMP.from, at)
  osc.frequency.exponentialRampToValueAtTime(THUMP.to, at + THUMP.hold * scale)
  amp.gain.setValueAtTime(THUMP.level * scale, at)
  amp.gain.exponentialRampToValueAtTime(0.001, at + THUMP.hold * scale)
  osc.connect(amp).connect(out)
  osc.start(at)
  osc.stop(at + THUMP.hold * scale + 0.02)
}

/** The string thrown `lead` s from now, popping into `out`. */
export function crackle(c: BaseAudioContext, out: AudioNode, lead: number): void {
  const thrown = c.currentTime + Math.max(0, lead)
  const noise = whiteNoise(c, BANG.hold + 0.1)
  const highpass = c.createBiquadFilter()
  highpass.type = 'highpass'
  highpass.frequency.value = FIZZ.cut
  burst(c, out, noise, thrown, FIRECRACKERS.fuse, FIZZ.level, highpass)

  POPS.forEach((after, i) => {
    const at = thrown + after
    if (i === POPS.length - 1) {
      // The big one: a wide crack, a deep thump, and a boom whose lowpass closes to a rumble.
      const lowpass = c.createBiquadFilter()
      lowpass.type = 'lowpass'
      lowpass.frequency.setValueAtTime(BANG.open, at)
      lowpass.frequency.exponentialRampToValueAtTime(BANG.shut, at + BANG.hold * 0.6)
      burst(c, out, noise, at, BANG.hold, BANG.level, lowpass)
      thump(c, out, at, 4)
      return
    }
    const band = c.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = CRACK.band[0] + Math.random() * (CRACK.band[1] - CRACK.band[0])
    band.Q.value = 0.8
    burst(c, out, noise, at, CRACK.hold, CRACK.level, band)
    thump(c, out, at, 1)
  })
}
