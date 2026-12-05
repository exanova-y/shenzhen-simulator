/**
 * Renders the songbook (songbook.ts) into five-second buffers, offline, once:
 * synthesised rather than recorded, so there is no licence to clear and nothing
 * to download. Four-on-the-floor kick, backbeat snare (and clap), hats, bass,
 * chords as offbeat stabs or a pumping pad, and the hook on its lead voice.
 */
import { PENTATONIC, SONGBOOK, type Lead, type Song } from './songbook.ts'

const LENGTH = 5 // s, one clip
const RATE = 22050 // Hz; a phone speaker passes nothing above 5 kHz, so half rate loses nothing

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

/** A tone with an attack and an exponential fall; returns the oscillator for bends and vibrato. */
function note(
  c: OfflineAudioContext,
  type: OscillatorType,
  freq: number,
  at: number,
  hold: number,
  level: number,
  attack = 0.005,
) {
  const osc = c.createOscillator()
  const amp = c.createGain()
  osc.type = type
  osc.frequency.value = freq
  amp.gain.setValueAtTime(0, at)
  amp.gain.linearRampToValueAtTime(level, at + attack)
  amp.gain.exponentialRampToValueAtTime(0.001, at + hold)
  osc.connect(amp).connect(c.destination)
  osc.start(at)
  osc.stop(at + hold + 0.02)
  return osc
}

/** A burst of high-passed noise: a snare's rattle, a hat's tick, a clap's slap. */
function hiss(
  c: OfflineAudioContext,
  noise: AudioBuffer,
  at: number,
  hold: number,
  cut: number,
  level: number,
) {
  const src = c.createBufferSource()
  const filter = c.createBiquadFilter()
  const amp = c.createGain()
  src.buffer = noise
  filter.type = 'highpass'
  filter.frequency.value = cut
  amp.gain.setValueAtTime(level, at)
  amp.gain.exponentialRampToValueAtTime(0.001, at + hold)
  src.connect(filter).connect(amp).connect(c.destination)
  src.start(at, Math.random() * 0.5)
  src.stop(at + hold)
}

function kick(c: OfflineAudioContext, at: number) {
  const osc = c.createOscillator()
  const amp = c.createGain()
  // The pitch drops fast: the click of the beater, then the drum's body.
  osc.frequency.setValueAtTime(140, at)
  osc.frequency.exponentialRampToValueAtTime(45, at + 0.12)
  amp.gain.setValueAtTime(0.9, at)
  amp.gain.exponentialRampToValueAtTime(0.001, at + 0.3)
  osc.connect(amp).connect(c.destination)
  osc.start(at)
  osc.stop(at + 0.32)
}

/** One note of the hook in its voice. */
function lead(c: OfflineAudioContext, voice: Lead, freq: number, at: number, step: number) {
  if (voice === 'flute') {
    // A dizi-like line: soft attack, sine body, a vibrato of a few cents.
    const osc = note(c, 'sine', freq, at, step * 0.95, 0.11, 0.03)
    const wobble = c.createOscillator()
    const depth = c.createGain()
    wobble.frequency.value = 5.5
    depth.gain.value = freq * 0.006
    wobble.connect(depth).connect(osc.frequency)
    wobble.start(at)
    wobble.stop(at + step)
  } else if (voice === 'pluck') {
    // A guzheng-like pluck: the string is pressed up into pitch, then rings away.
    const osc = note(c, 'triangle', freq, at, step * 1.6, 0.12)
    osc.frequency.setValueAtTime(freq * 0.97, at)
    osc.frequency.exponentialRampToValueAtTime(freq, at + 0.04)
  } else note(c, voice === 'saw' ? 'sawtooth' : 'square', freq, at, step * 0.9, 0.06)
}

async function render(song: Song): Promise<AudioBuffer> {
  const c = new OfflineAudioContext(1, LENGTH * RATE, RATE)
  const noise = c.createBuffer(1, RATE, RATE)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const beat = 60 / song.bpm
  const scale = song.scale ?? PENTATONIC
  for (let b = 0; b * beat < LENGTH; b++) {
    const at = b * beat
    const degree = song.chords[Math.floor(b / 4) % 4]
    const chord = song.root + degree
    // Minor on ii, iii and vi; major on I, IV and V.
    const tones = [0, [2, 4, 9].includes(degree) ? 3 : 4, 7]
    kick(c, at)
    if (b % 2 === 1) hiss(c, noise, at, 0.18, 1500, 0.5)
    if (song.clap && b % 2 === 1)
      for (const k of [0, 0.012, 0.024]) hiss(c, noise, at + k, 0.09, 900, 0.3)
    hiss(c, noise, at, 0.04, 7000, 0.12)
    hiss(c, noise, at + beat / 2, song.openHat ? 0.16 : 0.04, 6000, song.openHat ? 0.22 : 0.12)
    if (song.octaves)
      for (const half of [0, 1])
        note(c, 'sawtooth', hz(chord - 24 + 12 * half), at + (half * beat) / 2, beat * 0.45, 0.16)
    else note(c, 'sawtooth', hz(chord - 24), at, beat * 0.9, 0.18)
    for (const t of tones) {
      if (!song.pump) note(c, 'triangle', hz(chord + t), at + beat / 2, beat * 0.4, 0.09)
      // The pump: silent on the kick, swelling back through the beat.
      else note(c, 'sawtooth', hz(chord + t), at + 0.06, beat * 0.94, 0.045, beat * 0.6)
    }
    for (const half of [0, 1]) {
      const step = song.hook[(b * 2 + half) % song.hook.length]
      if (step >= 0)
        lead(c, song.lead, hz(song.root + 12 + scale[step]), at + (half * beat) / 2, beat / 2)
    }
  }
  const buffer = await c.startRendering()
  // Layers sum past full scale; normalise so the speaker chain sees one level for every song.
  const out = buffer.getChannelData(0)
  const peak = out.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
  if (peak > 0) for (let i = 0; i < out.length; i++) out[i] *= 0.9 / peak
  return buffer
}

let library: Promise<AudioBuffer[]> | null = null

/** The rendered songs, in SONGBOOK order; rendered on first use, once per page. */
export function songs(): Promise<AudioBuffer[]> {
  library ??= Promise.all(SONGBOOK.map(render))
  return library
}
