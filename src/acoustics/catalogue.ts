/**
 * What the store loudspeakers play: the tracks in public/sounds/music, looped
 * end to end like a radio, each store starting at its own point in the loop
 * (street/amplifiers.ts). loudspeaker.ts plays them. Plain data, no Web Audio,
 * so the street may schedule from it.
 */

export interface Track {
  /** file name in public/sounds/music */
  file: string
  title: string
  artist: string
  /** whole seconds */
  seconds: number
}

// Titles and artists from the files' own tags; lengths from ffprobe, rounded down.
export const PLAYLIST: Track[] = [
  { file: 'cpop-dj-1.mp3', title: '一笑江湖 - DJ版', artist: '闻人听書_', seconds: 165 },
  {
    file: 'cpop-dj-2.mp3',
    title: '精卫（万物终归向海） - DJ铁柱版',
    artist: '银翼杀手/DJ铁柱',
    seconds: 140,
  },
  { file: 'oxxxymiron-1.mp3', title: 'Где нас нет', artist: 'Oxxxymiron', seconds: 266 },
  {
    file: 'stacks-from-all-sides.mp3',
    title: '八方來財 (Stacks from All Sides)',
    artist: '攬佬SKAI ISYOURGOD',
    seconds: 173,
  },
  {
    file: 'playground.mp3',
    title: 'The Playground (Crypto Remix)',
    artist: 'Paper Idol/Crypto',
    seconds: 134,
  },
  { file: 'oxxxymiron-2.mp3', title: '1.Kla$', artist: 'Oxxxymiron', seconds: 121 },
  { file: 'what-you-say-dj.mp3', title: 'What You Say?', artist: 'Young Marco', seconds: 203 },
  { file: 'sidewalk.mp3', title: 'Sidewalk', artist: 'Paper Idol', seconds: 201 },
]

/**
 * Where a store starts each song: halfway in, past the intro, where a DJ remix
 * drops. Only the second half of every track is played.
 */
export const entry = (song: Track) => Math.floor(song.seconds / 2)
const played = (song: Track) => song.seconds - entry(song)

/** Seconds to play the whole playlist once, second halves only. */
export const LOOP = PLAYLIST.reduce((sum, song) => sum + played(song), 0)

/** Which track a store `time` s into its loop is playing, and how far into the track (from its middle on). */
export function programme(time: number): { index: number; at: number } {
  let left = ((time % LOOP) + LOOP) % LOOP
  for (let index = 0; index < PLAYLIST.length; index++) {
    const song = PLAYLIST[index]
    if (left < played(song)) return { index, at: entry(song) + left }
    left -= played(song)
  }
  // Only reached through rounding at the very end of the loop.
  return { index: 0, at: entry(PLAYLIST[0]) }
}
