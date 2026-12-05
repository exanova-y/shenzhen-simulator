/** The walker's frame shaken by a knock: a decaying wobble of the head. No three.js. */

const LENGTH = 1 // seconds a knock shakes the view
const ROLL = 0.09 // rad; peak tilt of the head
const NOD = 0.04 // rad; peak pitch
const RATE = 17 // rad/s; quick enough to read as a shake, slow enough not to strobe

/** Clock time of the last knock; a module value because the knock and the camera live in different components. */
export const jolt = { at: -Infinity }

export interface Wobble {
  roll: number
  pitch: number
}

/** The head's tilt at clock time `time`; still once LENGTH has passed since the knock. */
export function wobble(time: number): Wobble {
  const t = time - jolt.at
  if (t < 0 || t >= LENGTH) return { roll: 0, pitch: 0 }
  // Fades to exactly zero at LENGTH, so the view does not snap level.
  const fade = (1 - t / LENGTH) ** 2
  return {
    roll: ROLL * fade * Math.sin(RATE * t),
    pitch: NOD * fade * Math.sin(RATE * 1.4 * t + 1),
  }
}
