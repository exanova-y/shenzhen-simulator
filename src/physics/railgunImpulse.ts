/** Alexey's cartoon flight, measured in street coordinates relative to the bench. */
export const RAILGUN = {
  viewDistance: 30, // m from the bench, inside the middle detail range
  height: 50, // m from the street to the tip of the glare
  charge: 3, // s from the start of the 5–15 s excerpt to the original recording's 8 s hit
  ascent: 3.5, // s, half of the remaining seven seconds of audio
  gravity: 9.81, // m/s²
  excursion: 100, // m from the seat at the far end of the loop
  halfWidth: 12, // m either side of the heading
  spread: Math.PI / 12, // ±15 degrees around the player's horizontal view
  flips: 3, // whole backward turns before he lands
  beam: 0.3, // s the rail's trail stays lit
  afterglow: 5, // seconds from impact until the light and shockwave clear
  lie: 4, // s flat on his back after landing
  rise: 1, // s to sit up again
  answer: 1.5, // s after sitting up when he says his piece
}

const ease = (u: number) => u * u * (3 - 2 * u)
const clamp = (u: number) => Math.min(1, Math.max(0, u))

export const airtime = () => 2 * RAILGUN.ascent
export const recovery = () => airtime() + RAILGUN.lie + RAILGUN.rise + RAILGUN.answer

export type Pose = { east: number; north: number; lift: number; spin: number; over: number }
const seated: Pose = { east: 0, north: 0, lift: 0, spin: 0, over: 0 }

/** The vertical arc is ballistic. A choreographed horizontal ellipse brings him back
 * to the same seat, which free flight with horizontal velocity couldn't do. */
export function impulse(t: number, from = seated, heading = 0): Pose {
  if (t < 0) return seated
  if (t >= airtime()) {
    const lying = t - airtime() - RAILGUN.lie
    return { ...seated, over: 1 - ease(clamp(lying / RAILGUN.rise)) }
  }
  const u = t / airtime()
  const angle = 2 * Math.PI * u
  const along = (RAILGUN.excursion * (1 - Math.cos(angle))) / 2
  const across = RAILGUN.halfWidth * Math.sin(angle)
  const c = Math.cos(heading),
    s = Math.sin(heading)
  // A repeat starts at the current pose and rejoins the new loop at its apex.
  const carry = 1 - ease(clamp(2 * u))
  const lift = (RAILGUN.gravity * t * (airtime() - t)) / 2
  return {
    east: along * c - across * s + from.east * carry,
    north: along * s + across * c + from.north * carry,
    lift: lift + from.lift * Math.max(0, 1 - 2 * u) ** 2,
    spin: RAILGUN.flips * angle + (from.spin % (2 * Math.PI)) * (1 - u),
    over: ease(clamp(2 * u - 1)) + from.over * carry,
  }
}

export function flight(aim: number, random: () => number, from?: Pose) {
  const heading = aim + (2 * random() - 1) * RAILGUN.spread
  return (time: number) => impulse(time, from, heading)
}
