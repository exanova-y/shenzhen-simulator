/**
 * Alexey struck by the walker's railgun, cartoon-style: the slug's impulse throws him straight up
 * off his seat, turning backflips, and he comes down on the same seat flat on his back, lies there,
 * then sits up. A function of the seconds since impact. Pure: no state, no three.js.
 */
export const RAILGUN = {
  charge: 3, // s from the start of the 5–15 s excerpt to the original recording's 8 s hit
  launch: 14, // m/s straight up: about 10 m high
  gravity: 9.81, // m/s²
  flips: 3, // whole backward turns before he lands
  beam: 0.3, // s the rail's trail stays lit
  lie: 4, // s flat on his back after landing
  rise: 1, // s to sit up again
  answer: 1.5, // s after sitting up when he says his piece
}

const ease = (u: number) => u * u * (3 - 2 * u)
const clamp = (u: number) => Math.min(1, Math.max(0, u))

/** s from impact to landing: a projectile's time of flight. */
export const airtime = () => (2 * RAILGUN.launch) / RAILGUN.gravity

/** s from impact until he answers. */
export const recovery = () => airtime() + RAILGUN.lie + RAILGUN.rise + RAILGUN.answer

/**
 * `t` s after impact: `lift` m above his seat, `spin` rad of whole backflips done (a multiple of 2π
 * once landed), and `over` how far onto his back (0 sitting, 1 flat), as syncope.ts gives it. Over
 * the last half of the flight he tips onto his back, so the backflips end with him flat.
 */
type Pose = { lift: number; spin: number; over: number }
export function impulse(t: number, from?: Pose): Pose {
  const flight = airtime()
  if (t < 0) return { lift: 0, spin: 0, over: 0 }
  if (t < flight) {
    const u = t / flight
    const lift = RAILGUN.launch * t - (RAILGUN.gravity * t * t) / 2
    // Blend from the last pose into the same arc so rapid repeats cannot stack height.
    const carry = 1 - ease(clamp(2 * u))
    return {
      lift: lift + Math.max(0, (from?.lift ?? 0) - lift) * carry,
      spin: RAILGUN.flips * 2 * Math.PI * u + ((from?.spin ?? 0) % (2 * Math.PI)) * (1 - u),
      over: ease(clamp(2 * u - 1)) + (from?.over ?? 0) * carry,
    }
  }
  const lying = t - flight - RAILGUN.lie
  return { lift: 0, spin: 0, over: 1 - ease(clamp(lying / RAILGUN.rise)) }
}
