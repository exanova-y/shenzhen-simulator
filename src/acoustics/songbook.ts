/**
 * The synthesised songs the phones play: chart-pop and disco loops, and three
 * in Chinese pop styles. Every melody here is written for this project; none
 * copies a real song. No Web Audio: pop.ts renders these.
 */

/** The voice the hook is played on. */
export type Lead = 'square' | 'saw' | 'flute' | 'pluck'

export interface Song {
  name: string
  bpm: number
  /** MIDI note of the key's root */
  root: number
  /** the four chords, as semitones above the root, a bar each */
  chords: number[]
  /** the hook: steps up the scale per eighth note, -1 for a rest; loops */
  hook: number[]
  /** semitones of the scale the hook climbs; pentatonic unless given */
  scale?: number[]
  lead: Lead
  /** disco's bass: root and octave alternating on eighths, instead of one root a beat */
  octaves?: boolean
  /** an open hi-hat on every offbeat: the "tss" between kicks that makes it disco */
  openHat?: boolean
  /** a clap layered on the backbeat snare */
  clap?: boolean
  /** chords held as a pad that ducks under every kick and swells back: the EDM pump */
  pump?: boolean
  /** how often a phone plays it, relative to the others; 1 unless given */
  weight?: number
}

// The Chinese bangers come up three times as often as each generic loop: about two clips
// in three, so the street sounds like Shenzhen's feeds rather than an anywhere chart.
const BANGER = 3

/** 宫商角徵羽 and up an octave: the gong mode, the scale most Chinese folk and pop melodies sit on. */
export const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16]

// I–V–vi–IV, vi–IV–I–V and I–vi–IV–V carry the chart songs; the Royal Road
// (王道进行, IV–V–iii–vi) carries Mandopop and J-pop.
export const SONGBOOK: Song[] = [
  {
    name: 'chart',
    bpm: 120,
    root: 60,
    chords: [0, 7, 9, 5],
    hook: [0, 2, 4, 2, -1, 4, 3, 2],
    lead: 'square',
    openHat: true,
  },
  {
    name: 'sway',
    bpm: 104,
    root: 57,
    chords: [9, 5, 0, 7],
    hook: [4, -1, 4, 3, 2, -1, 0, 2],
    lead: 'square',
    clap: true,
  },
  {
    name: 'mirrorball',
    bpm: 124,
    root: 62,
    chords: [0, 9, 5, 7],
    hook: [2, 2, 4, -1, 5, 4, 2, 0],
    lead: 'saw',
    octaves: true,
    openHat: true,
  },
  {
    name: 'roller',
    bpm: 118,
    root: 55,
    chords: [0, 7, 9, 5],
    hook: [0, -1, 2, 4, 4, -1, 3, 2],
    lead: 'pluck',
    octaves: true,
    openHat: true,
    clap: true,
  },
  {
    name: 'strobe',
    bpm: 126,
    root: 64,
    chords: [9, 5, 0, 7],
    hook: [5, 4, 2, -1, 2, 4, -1, 0],
    lead: 'square',
    octaves: true,
    openHat: true,
    clap: true,
  },
  // 广场舞: the square-dance disco of every evening plaza, fast four-on-the-floor
  // under a bright flute line that walks the gong mode and lands on the tonic.
  {
    name: '广场舞',
    weight: BANGER,
    bpm: 132,
    root: 62,
    chords: [0, 9, 5, 7],
    hook: [4, 4, 3, 2, 3, -1, 2, 0, 1, 2, 3, 4, 2, -1, 0, -1],
    lead: 'flute',
    octaves: true,
    openHat: true,
    clap: true,
  },
  // Mandopop disco: the Royal Road under a plucked, guzheng-like hook.
  {
    name: '王道',
    weight: BANGER,
    bpm: 112,
    root: 59,
    chords: [5, 7, 4, 9],
    hook: [2, 3, 4, -1, 4, 5, 4, 3, 2, -1, 1, 2, 0, -1, -1, 1],
    lead: 'pluck',
    octaves: true,
    openHat: true,
  },
  // 抖音 electro: a minor loop, a pumping pad, a short saw riff that repeats so it sticks.
  {
    name: '抖音',
    weight: BANGER,
    bpm: 128,
    root: 57,
    chords: [9, 5, 0, 7],
    hook: [5, -1, 5, 4, -1, 2, 4, -1],
    lead: 'saw',
    pump: true,
    clap: true,
  },
]

const TOTAL = SONGBOOK.reduce((sum, song) => sum + (song.weight ?? 1), 0)

/** The song a uniform draw `u` in [0, 1) picks, each as likely as its weight: an index into SONGBOOK. */
export function choose(u: number): number {
  let left = u * TOTAL
  for (let i = 0; i < SONGBOOK.length; i++) {
    left -= SONGBOOK[i].weight ?? 1
    if (left < 0) return i
  }
  return SONGBOOK.length - 1
}
