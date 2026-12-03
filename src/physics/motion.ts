/** Vertical motion for the walker: gravity, jumping and free flight. No three.js. */

const G = 9.81 // m/s²; standard gravity, shared by jump arcs and Shift descents
const JUMP_SPEED = 4.2 // m/s; √(2·G·0.9) so jumps still peak near 0.9 m
const FLY_SPEED = 8 // m/s vertical climb while flying
const MAX_HEIGHT = 300 // m; well above the tallest building on the slab
const DOUBLE_TAP_MS = 300

/** Detects a second press of the same key within DOUBLE_TAP_MS. */
export class DoubleTap {
  private last = new Map<string, number>()

  /** Records a press; true when it completes a double tap. */
  press(code: string, now: number): boolean {
    const previous = this.last.get(code)
    if (previous !== undefined && now - previous < DOUBLE_TAP_MS) {
      // Forget it so a triple tap is not two double taps.
      this.last.delete(code)
      return true
    }
    this.last.set(code, now)
    return false
  }
}

/**
 * Vertical state. `height` is the feet's height above street level (paving = 0);
 * `floor` is the surface currently under them, which may be a planter, a roof
 * or the bed of the canal.
 */
export type Vertical = { height: number; velocity: number; flying: boolean; floor: number }

export function grounded(state: Vertical): boolean {
  return !state.flying && state.height <= state.floor
}

/** Launch a jump if standing on the ground. */
export function jump(state: Vertical): void {
  if (grounded(state)) state.velocity = JUMP_SPEED
}

/** Enter flight where you are, or leave it and fall. */
export function toggleFlight(state: Vertical): void {
  state.flying = !state.flying
  state.velocity = 0
}

/** Semi-implicit Euler under gravity: v += −G·dt, then h += v·dt. */
function fall(state: Vertical, dt: number): void {
  state.velocity -= G * dt
  state.height += state.velocity * dt
}

/** Advance one frame. `rise` is +1 up, −1 down, 0 hover; only used while flying. */
export function stepVertical(state: Vertical, rise: number, dt: number): void {
  if (state.flying) {
    if (rise < 0) {
      // Shift releases lift: the walker free-falls and speed builds by G each second.
      fall(state, dt)
    } else {
      // Climbing and hovering are powered, so momentum from a dive is cancelled.
      state.velocity = rise * FLY_SPEED
      state.height += state.velocity * dt
    }
    state.height = Math.min(MAX_HEIGHT, state.height)
    // Descending onto a surface lands, as in most flying sandbox games.
    if (state.height <= state.floor) {
      state.height = state.floor
      state.velocity = 0
      state.flying = false
    }
    return
  }
  fall(state, dt)
  // Also covers stepping up a kerb: the floor rose under the feet, so they are lifted onto it.
  if (state.height <= state.floor) {
    state.height = state.floor
    state.velocity = 0
  }
}
