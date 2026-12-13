// Spoken lines laid out on the clock. A timeline is a pure function of time,
// so a speaker's bubble and mouth read it on their own, with no shared state.

export type Speaker = 'yudhister' | 'guzey' | 'jensen'

/** One line of a script: who says it, and what. */
export type Line = [Speaker, string]

/** Seconds per character spoken; lines are read at a relaxed talking pace. */
export const PER_CHAR = 0.055
// A line stays up this long after it is spoken, so it can be finished reading.
const LINGER = 1.4
const BETWEEN = 0.5 // pause before the reply

export interface Utterance {
  speaker: Speaker
  text: string
  /** seconds since the line began */
  elapsed: number
  /** a key unique to this line in this cycle */
  id: number
}

interface Slot {
  start: number
  end: number
  speaker: Speaker
  text: string
}

/**
 * Lays out `scenes` (each a run of lines said back to back) one after another,
 * `quiet` seconds of silence after each, starting `first` seconds in and
 * repeating for ever. Returns the line being said at a given clock time. A line
 * runs for its reading time, or for `spoken` seconds if that says it was recorded longer.
 */
export function timeline(
  scenes: Line[][],
  {
    quiet,
    first,
    spoken = () => undefined,
  }: { quiet: number; first: number; spoken?: (line: Line) => number | undefined },
): (time: number) => Utterance | null {
  const slots: Slot[] = []
  let t = 0
  for (const lines of scenes) {
    for (const [speaker, text] of lines) {
      const end = t + Math.max(text.length * PER_CHAR, spoken([speaker, text]) ?? 0) + LINGER
      slots.push({ start: t, end, speaker, text })
      t = end + BETWEEN
    }
    t += quiet
  }
  const period = t
  return (time) => {
    if (time < first) return null
    const at = (time - first) % period
    const cycle = Math.floor((time - first) / period)
    const i = slots.findIndex((slot) => at >= slot.start && at < slot.end)
    if (i < 0) return null
    const { speaker, text, start } = slots[i]
    return { speaker, text, elapsed: at - start, id: cycle * slots.length + i }
  }
}

/**
 * A line cut into its phrases (sentences, each keeping its closing mark), with
 * the second each begins: spread by length over `seconds`, so long ones last longer.
 */
export function phrasing(text: string, seconds: number): { text: string; start: number }[] {
  const parts = text.match(/[^.!?]+[.!?]*/g)?.map((s) => s.trim()) ?? [text]
  const total = parts.reduce((sum, part) => sum + part.length, 0)
  let reached = 0
  return parts.map((part) => {
    const start = (reached / total) * seconds
    reached += part.length
    return { text: part, start }
  })
}
