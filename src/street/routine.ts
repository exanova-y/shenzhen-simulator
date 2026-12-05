/**
 * What an executive does between rides, as a Markov chain. No three.js.
 *
 * Five activities. Three are timed: every minute spent standing on a roof,
 * chatting or in the office ends in a draw from that activity's row of the
 * transition matrix. Two end on an event: a ride when the trolley reaches the
 * low mast, a glide when the feet touch the street. Every row sums to 1, so
 * the matrix is stochastic and the chain has a stationary distribution: the
 * share of time, in the long run, the staff spend at each activity.
 */

export const ACTIVITIES = ['ride', 'roof', 'chat', 'office', 'glide'] as const
export type Activity = (typeof ACTIVITIES)[number]

/** Seconds between draws for a timed activity. */
export const DWELL = 60

/** Rows: from; entries: probability of each next activity. Omitted entries are 0. */
export const CHAIN: Record<Activity, Partial<Record<Activity, number>>> = {
  // Reaching a roof by zipline.
  ride: { roof: 1 },
  // Having landed: in through the roof's stairhead door, off the edge on a wing,
  // or a chat (with a colleague on the same roof, else on the phone).
  roof: { office: 0.5, glide: 0.2, chat: 0.3 },
  // A conversation's end is decided the same way, so it may run on another minute.
  chat: { office: 0.5, glide: 0.2, chat: 0.3 },
  // Back out after a mean of two minutes, to take the next line (the lift is not shown).
  office: { office: 0.5, ride: 0.5 },
  // A glider walks into the building it landed beside.
  glide: { office: 1 },
}

/** The next activity from `from`, given a uniform draw `u` in [0, 1). */
export function next(from: Activity, u: number): Activity {
  let sum = 0
  for (const to of ACTIVITIES) {
    sum += CHAIN[from][to] ?? 0
    if (u < sum) return to
  }
  // Only reached through rounding with u close to 1.
  return ACTIVITIES.findLast((to) => (CHAIN[from][to] ?? 0) > 0)!
}

/** The matrix as rows and columns in ACTIVITIES order. */
export function matrix(): number[][] {
  return ACTIVITIES.map((from) => ACTIVITIES.map((to) => CHAIN[from][to] ?? 0))
}

/** The chain's stationary distribution π = πP, by power iteration: shares of transitions, not of time. */
export function stationary(steps = 500): number[] {
  const p = matrix()
  let pi = ACTIVITIES.map(() => 1 / ACTIVITIES.length)
  for (let k = 0; k < steps; k++)
    pi = ACTIVITIES.map((_, j) => pi.reduce((sum, share, i) => sum + share * p[i][j], 0))
  return pi
}

/**
 * Long-run share of time at each activity: πᵢ·hᵢ normalised, where hᵢ is the
 * mean seconds per visit. A timed activity's visit is one DWELL, since staying
 * on is itself a draw; a ride or glide lasts as long as its physics takes.
 */
export function occupancy(holding: Record<Activity, number>): number[] {
  const weights = stationary().map((share, i) => share * holding[ACTIVITIES[i]])
  const total = weights.reduce((sum, w) => sum + w, 0)
  return weights.map((w) => w / total)
}
