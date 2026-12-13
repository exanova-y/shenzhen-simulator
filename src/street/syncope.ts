/**
 * Alexey fainting at the end of the walker's complaint, and Yudhister tugging
 * him back: how far over he is and how hard Yudhister pulls, as a function of
 * the seconds since the walker stopped talking. Back up within 10 s, then he
 * answers. Pure: no state, no three.js.
 */
export const SYNCOPE = {
  fall: 0.5, // s to keel over backwards
  oh: 0.6, // s after the end when Yudhister, head turned to him, says "Oh dear."
  tug: 2, // s after the end when Yudhister leans over and starts pulling
  revive: 8, // s after the end when he starts to sit back up
  rise: 1, // s to sit up again
  answer: 9.5, // s after the end when he says his piece: up, and a breath
}

const ease = (u: number) => u * u * (3 - 2 * u)
const clamp = (u: number) => Math.min(1, Math.max(0, u))

/** How far over Alexey is (0 sitting, 1 flat on his back) and how hard Yudhister tugs (0–1), `t` s after the end. */
export function syncope(t: number): { over: number; tug: number } {
  const { fall, tug, revive, rise } = SYNCOPE
  const over = t < revive ? ease(clamp(t / fall)) : 1 - ease(clamp((t - revive) / rise))
  // Leaning in over 0.3 s, pulling until Alexey is half up again, then letting go.
  const pull =
    t < revive + rise / 2 ? clamp((t - tug) / 0.3) : 1 - clamp((t - revive - rise / 2) / 0.3)
  return { over: t < 0 ? 0 : over, tug: pull }
}
