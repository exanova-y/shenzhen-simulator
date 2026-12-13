// Seconds from the last word of the complaint. Alexey recovers on his own.
export const SYNCOPE = {
  fall: 0.5, // s to keel over backwards
  oh: 0.6, // s after the end when Yudhister says "Oh dear."
  revive: 8, // s after the end when he starts to sit back up
  rise: 1, // s to sit up again
  answer: 9.5, // s after the end when he says his piece: up, and a breath
}

const ease = (u: number) => u * u * (3 - 2 * u)
const clamp = (u: number) => Math.min(1, Math.max(0, u))

/** Alexey's tilt from sitting upright (0) to lying flat (1). */
export function syncope(t: number) {
  const { fall, revive, rise } = SYNCOPE
  const over = t < revive ? ease(clamp(t / fall)) : 1 - ease(clamp((t - revive) / rise))
  return { over }
}
