/**
 * A lo-fi chain for the store loudspeakers: a cheap cabinet's narrow band, a
 * little grit from coarse quantisation, the slow wow and fast flutter of worn
 * tape, and the crackle and hiss of a dusty record underneath.
 */

const BAND = { low: 140, high: 3400 } // Hz; no sub-bass, no air, as from a plastic box
const BOX = { frequency: 1200, gain: 4 } // Hz, dB; the boxy midrange bump
const STEPS = 96 // quantisation levels each side of zero: about 7.5 bits, audible but not harsh
const DRIVE = 1.6 // into the soft clipper, so peaks round off like an overdriven amp
const WOW = { rate: 0.5, depth: 0.0015 } // Hz, s of delay swing: the slow pitch sway
const FLUTTER = { rate: 6.3, depth: 0.0002 }
const BASE_DELAY = 0.012 // s; the swing needs room on both sides
// Squashed hard like a street PA, which is also what keeps it from clipping when turned up.
const LIMIT = { threshold: -14, ratio: 12, knee: 6, attack: 0.003, release: 0.15 }
const CRACKLE = { seconds: 4, rate: 0.00035, hiss: 0.012, level: 0.35 }

export interface Chain {
  input: AudioNode
  output: AudioNode
  close(): void
}

/** The clipper and quantiser as one transfer curve: tanh, then rounded to STEPS. */
function grit(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(2048)
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1
    curve[i] = Math.round(Math.tanh(DRIVE * x) * STEPS) / STEPS
  }
  return curve
}

/** A loop of sparse clicks over faint hiss. */
function dust(context: BaseAudioContext): AudioBuffer {
  const length = Math.floor(context.sampleRate * CRACKLE.seconds)
  const buffer = context.createBuffer(1, length, context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) {
    const click =
      Math.random() < CRACKLE.rate
        ? (Math.random() * 0.6 + 0.2) * Math.sign(Math.random() - 0.5)
        : 0
    data[i] = click + (Math.random() * 2 - 1) * CRACKLE.hiss
  }
  return buffer
}

export function lofi(context: AudioContext): Chain {
  const input = context.createGain()
  const low = new BiquadFilterNode(context, { type: 'highpass', frequency: BAND.low })
  const high = new BiquadFilterNode(context, { type: 'lowpass', frequency: BAND.high, Q: 0.9 })
  const box = new BiquadFilterNode(context, { type: 'peaking', ...BOX })
  const shaper = new WaveShaperNode(context, { curve: grit() })
  const tape = new DelayNode(context, { delayTime: BASE_DELAY, maxDelayTime: 0.05 })
  const output = context.createGain()
  const limit = new DynamicsCompressorNode(context, LIMIT)
  input.connect(low).connect(high).connect(box).connect(shaper).connect(tape).connect(limit)
  limit.connect(output)

  const swings = [WOW, FLUTTER].map(({ rate, depth }) => {
    const lfo = new OscillatorNode(context, { frequency: rate })
    lfo.connect(new GainNode(context, { gain: depth })).connect(tape.delayTime)
    lfo.start()
    return lfo
  })

  const record = new AudioBufferSourceNode(context, { buffer: dust(context), loop: true })
  const crackle = new GainNode(context, { gain: CRACKLE.level })
  record
    .connect(new BiquadFilterNode(context, { type: 'highpass', frequency: 900 }))
    .connect(crackle)
  crackle.connect(output)
  record.start()

  return {
    input,
    output,
    close() {
      for (const lfo of swings) lfo.stop()
      record.stop()
    },
  }
}
