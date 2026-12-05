/** Falling off a tree, as against climbing down it. No three.js. */
import { grounded, type Vertical } from './motion.ts'

// Metres of free fall that count as a fall: more than a jump off a bough (0.9 m) or a
// planter's lip, less than the lowest boughs (about 4 m).
const DROP = 2
// Metres; a floor this low is the street, a planter or the canal bed, not the tree.
const LOW = 1

/** Falls off trees, counted; a module value because the climb and the points live in different components. */
export const tumbles = { count: 0 }

/**
 * Watches the walker frame by frame. They are "up a tree" from the moment they
 * grip a trunk until they are back at street level; a free fall of DROP or more
 * while up a tree is a fall off it. Climbing down the trunk never falls, and a
 * glide or a zipline ride (`carried`) is flying off, not falling.
 */
export class Tumble {
  private up = false
  /** height the current free fall began from, or −∞ when not falling */
  private top = -Infinity

  /** True on the frame a fall off a tree lands. `clinging`: on a trunk this frame. */
  observe(v: Vertical, clinging: boolean, carried: boolean): boolean {
    if (carried || v.flying) {
      this.up = false
      this.top = -Infinity
      return false
    }
    if (clinging) {
      this.up = true
      this.top = -Infinity
      return false
    }
    if (!grounded(v)) {
      this.top = Math.max(this.top, v.height)
      return false
    }
    const fell = this.up && this.top - v.height >= DROP
    this.top = -Infinity
    // Standing on the boughs is still up the tree; the street is not.
    if (fell || v.floor <= LOW) this.up = false
    return fell
  }
}
