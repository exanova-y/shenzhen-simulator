/**
 * A string of Chinese firecrackers (鞭炮) thrown at Alexey's feet with "Happy New Year!": the fuse
 * burns down the string, each cracker pops in turn, and the last and biggest ejects him straight
 * up off his seat in backflips; he comes down flat on his back on the same seat, lies there, then
 * sits up. Functions of the seconds since the throw, shared by the picture (Firecrackers.tsx) and
 * the sound (acoustics/firecrackers.ts) so every pop is heard as it is seen. Pure: no three.js.
 */
export const FIRECRACKERS = {
  count: 16, // crackers on the string; the last is the big one
  fuse: 0.8, // s from the throw until the first pops
  gap: [0.05, 0.14], // s between pops, drawn at random within
  bang: 0.35, // s the big one waits after the rest
  launch: 12, // m/s straight up: about 7 m high
  gravity: 9.81, // m/s²
  flips: 2, // whole backward turns before he lands
  lie: 4, // s flat on his back after landing
  rise: 1, // s to sit up again
  answer: 1.5, // s after sitting up when he says his piece
  seed: 20270217, // the Year of the Goat's new year: the same string every time
}

const ease = (u: number) => u * u * (3 - 2 * u)
const clamp = (u: number) => Math.min(1, Math.max(0, u))

/** Seconds after the throw that each cracker pops, in order along the string. */
export const POPS: number[] = (() => {
  let a = FIRECRACKERS.seed
  const rand = () => ((a = (a * 16807) % 2147483647) - 1) / 2147483646
  const [lo, hi] = FIRECRACKERS.gap
  const times = [FIRECRACKERS.fuse]
  for (let i = 1; i < FIRECRACKERS.count - 1; i++)
    times.push(times[i - 1] + lo + (hi - lo) * rand())
  times.push(times[times.length - 1] + FIRECRACKERS.bang)
  return times
})()

/** s from the throw to the big bang that ejects him. */
export const ejection = () => POPS[POPS.length - 1]

/** s in the air: a projectile's time of flight. */
export const airtime = () => (2 * FIRECRACKERS.launch) / FIRECRACKERS.gravity

/** s from the throw until he answers. */
export const recovery = () =>
  ejection() + airtime() + FIRECRACKERS.lie + FIRECRACKERS.rise + FIRECRACKERS.answer

/**
 * `t` s after the throw: `lift` m above his seat, `spin` rad of whole backflips (a multiple of 2π
 * once landed), and `over` how far onto his back (0 sitting, 1 flat), as syncope.ts gives it. Over
 * the last half of the flight he tips onto his back, so the flips end with him flat.
 */
export function impulse(t: number): { lift: number; spin: number; over: number } {
  const [flight, s] = [airtime(), t - ejection()]
  if (s < 0) return { lift: 0, spin: 0, over: 0 }
  if (s < flight) {
    const u = s / flight
    const lift = FIRECRACKERS.launch * s - (FIRECRACKERS.gravity * s * s) / 2
    return { lift, spin: FIRECRACKERS.flips * 2 * Math.PI * u, over: ease(clamp(2 * u - 1)) }
  }
  const lying = s - flight - FIRECRACKERS.lie
  return { lift: 0, spin: 0, over: 1 - ease(clamp(lying / FIRECRACKERS.rise)) }
}
