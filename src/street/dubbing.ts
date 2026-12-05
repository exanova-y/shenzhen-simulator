/**
 * Who in the crowd has a recorded voice, and which of their lines were
 * recorded. The one Indian walker reading a phone (MIX is ordered by origin and
 * PHONES by position, so there is exactly one) speaks in ElevenLabs' "Viraj".
 * Clips are made by scripts/viraj.ts; a line without one stays a silent bubble.
 * No three.js.
 */
import type { Look } from './crowdDemographics.ts'
import { ANSWERS } from './retort.ts'
import { APOLOGIES, REACTIONS } from './scrollPhone.ts'

export const VIRAJ = 'fPIfC3elMLbN9tNwMXkw'

// Viraj speaks English and Hindi; the Chinese lines stay text rather than be read in an accent.
// xswl and yyds are pinyin initials: Chinese slang in Latin letters.
const PINYIN = new Set(['xswl', 'yyds'])
const latin = (line: string) => !/[㐀-鿿]/.test(line) && !PINYIN.has(line)

/** Every line the voiced walker can say aloud, once each. */
export const LINES = [
  ...new Set(
    [...Object.values(ANSWERS).flatMap((a) => a.takes.flat()), ...REACTIONS, ...APOLOGIES].filter(
      latin,
    ),
  ),
].filter((line) => /[a-z]/i.test(line))

/** The file name a line is recorded under: lower case, runs of anything else as one dash. */
export const slug = (line: string) =>
  line
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** Whether this person speaks with the recorded voice. */
export const voiced = (look: Look) => look.origin === 'indian' && look.phone === 'reading'
