/**
 * The walker: where they are, how they are moving, and one frame of it. The
 * update half of walking; WalkControls.tsx is the input half and draws
 * nothing either, and the camera is the walker's eye. Run as a system
 * (gameState.ts), so the walker stands still once the game is over.
 */
import { BlastRetreat } from './blastRetreat.ts'
import type { Camera } from 'three'
// From the one door, a line per concern so the list stays readable: walking, the air, the rest.
import { DoubleTap, Gait, climb, confine, grounded, jump, stepVertical } from '../physics/index.ts'
import { Wind, fold, instruments, meter, settle, soar, wingTap } from '../physics/index.ts'
import { Tumble, clip, report, ride, toggleFlight, tumbles } from '../physics/index.ts'
import { beacon, home, launch } from '../physics/index.ts'
import type { Glide, Homing, Ride, Vertical } from '../physics/index.ts'
import type { Point } from '../street/types.ts'
import { Ferry, type Footing } from './ferry.ts'
import type { Terrain } from './terrain.ts'
export type { Terrain }
import type { RootState } from '@react-three/fiber'
import type { System } from '../gameState.ts'
const WALK_SPEED = 6 // m/s; brisk, so 300 m takes under a minute
const RUN_FACTOR = 4
const TURN_SPEED = 1.6 // rad/s
const MAX_PITCH = Math.PI / 2 - 0.05
export const EYE_HEIGHT = 1.7 // metres

/** +1, −1 or 0 depending on which of two keys is held. */
function axis(held: Set<string>, positive: string, negative: string): number {
  return Number(held.has(positive)) - Number(held.has(negative))
}

/**
 * Told of each frame's stride, to sound the steps (acoustics/footfall.ts). Handed in, not
 * imported: the walker then knows nothing of sound, and runs under test without an audio stack.
 */
export type Tread = (
  gait: Gait,
  ground: Footing,
  body: Vertical,
  stride: { at: Point; speed: number; fall: number; running: boolean },
  dt: number,
) => void

/**
 * First-person walk: W/S forward and back, A/D sidestep, arrow keys or a mouse
 * drag turn the head, Shift or a double-tapped W runs. Space jumps; a double-tapped
 * Space toggles flight, in which Space rises and Shift or S sinks. On a torus, a
 * double tap in the air (or off a run) spreads a wing instead of dropping
 * (flight.ts wingTap): it pitches with the gaze, banks toward it, S is the airbrake. W into a tree trunk
 * climbs it, S climbs down, and letting go of both holds on. E catches a zipline
 * within reach (trolley.ts): S brakes, E or Space lets go. The walker collides
 * with the relief, stands on whatever is underfoot and is kept on the slab, or
 * on a torus crosses its edges. With a beacon set (scene/Beacon.tsx) Space flies to it
 * (homing.ts), and Space again on the way drops out of the flight.
 */
export class Walker {
  /** keys held now, by physical code */
  held = new Set<string>()
  // Boxed, as React refs are: the mouse look and the spawn (hooks) write the head's angles too.
  yaw = { current: 0 }
  pitch = { current: 0 }
  private vertical: Vertical = { height: 0, velocity: 0, flying: false, floor: 0 }
  // Held W after a double tap runs until W is released.
  sprint = false
  private gait = new Gait()
  private glide: Glide | null = null
  // Horizontal speed last frame: the ground speed a wing launches with.
  private pace = 0
  private fromGround = true
  private trolley: Ride | null = null
  private homing: Homing | null = null
  private retreat = new BlastRetreat()
  private wind = new Wind()
  private tumble = new Tumble()
  private ferry = new Ferry()
  private taps = new DoubleTap()
  private tread: Tread

  constructor(tread: Tread = () => {}) {
    this.tread = tread
  }

  /** A key newly pressed (not a repeat) at `time`, with the walker at `at` on the street. */
  press(code: string, time: number, at: [number, number], { cell, spans }: Terrain): void {
    const double = this.taps.press(code, time)
    if (code === 'KeyW' && double) this.sprint = true
    const hung = this.trolley
    if (code === 'KeyE' || (hung && code === 'Space')) {
      this.trolley = hung ? null : clip(spans, at, this.vertical.height)
      // Hands on the cable: the wing folds; let go, and a double tap may spread it again.
      if (this.trolley) this.glide = null
      this.fromGround = false
      return
    }
    if (code !== 'Space') return
    const v = this.vertical
    if (cell && (this.homing || beacon.target)) {
      // To the beacon; pressed again on the way, out of the flight to fall where it is.
      this.homing = this.homing ? null : launch(at, v, cell)
      this.glide = null
      return
    }
    if (!double) {
      // Whether this tap left the ground, which decides what a second tap does.
      this.fromGround = grounded(v)
      jump(v)
    } else if (!cell) toggleFlight(v)
    else this.glide = wingTap(this.glide, v, this.fromGround, this.pace, this.yaw.current)
  }

  /** One frame: `delta` seconds at clock `elapsed`, moving `camera`, the walker's eye. */
  step(camera: Camera, elapsed: number, delta: number, terrain: Terrain): void {
    const { extent, relief, throng, cell, spans } = terrain
    const begun = performance.now()
    const keys = this.held
    // Leaving the torus mid-glide folds the wing; the plain slab has powered flight only.
    if (!cell && this.glide) {
      fold(this.glide, this.vertical)
      this.glide = null
    }
    // Cap the step so a stalled tab does not teleport the walker.
    const dt = Math.min(delta, 0.1)
    this.ferry.carry(camera.position, this.vertical, elapsed)
    const from: Point = [camera.position.x, -camera.position.z]
    const pull = this.retreat.step(elapsed, from, this.vertical.height, terrain, this, EYE_HEIGHT)
    this.yaw.current += axis(keys, 'ArrowLeft', 'ArrowRight') * TURN_SPEED * dt
    this.pitch.current += axis(keys, 'ArrowUp', 'ArrowDown') * TURN_SPEED * dt
    this.pitch.current = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, this.pitch.current))
    camera.rotation.set(this.pitch.current, this.yaw.current, 0)
    const forward = axis(keys, 'KeyW', 'KeyS')
    const right = axis(keys, 'KeyD', 'KeyA')
    const shift = keys.has('ShiftLeft') || keys.has('ShiftRight')
    const flying = this.vertical.flying
    // While flying, Shift and S sink instead of running and backing up.
    const sink = flying && (shift || keys.has('KeyS'))
    const running = this.sprint || (shift && !flying)
    const step = WALK_SPEED * (running ? RUN_FACTOR : 1) * dt
    const sin = Math.sin(this.yaw.current)
    const cos = Math.cos(this.yaw.current)
    // Street coordinates are x east, y north; three.js has north at −z.
    const ahead = flying ? Math.max(0, forward) : forward
    const east = (-sin * ahead + cos * right) * step
    const north = (cos * ahead + sin * right) * step
    const v = this.vertical
    const agents = throng.agents.map((a) => a.position)
    const wing = this.glide
    // The wind blows on whether or not anyone is flying, so it is never stale.
    const air = this.wind.step(dt)
    const view = { pitch: this.pitch.current, yaw: this.yaw.current, brake: forward < 0 }
    const hung = this.trolley
    const flight = this.homing
    const [x, y] = hung
      ? ride(hung, v, forward < 0, dt)
      : flight
        ? home(flight, v, dt, this.yaw, this.pitch)
        : wing
          ? soar(wing, v, from, relief, agents, view, air, dt)
          : this.ferry.walk(from, relief, pull ?? [east, north], agents, v.height)
    const at = confine([x, y], extent, cell)
    camera.position.x = at[0]
    camera.position.z = -at[1]
    v.floor = this.ferry.floor(at, v.height, relief.floor(at, v.height))
    // Landing on the canal bed in the same frame zeroes the velocity, so keep the speed before it.
    const falling = v.velocity
    const trunk = relief.grip(at, v.height)
    let clinging = false
    if (hung) {
      // The arrester has stopped the trolley at the low mast: step off onto the roof.
      if (hung.t >= 1) this.trolley = null
    } else if (flight) {
      if (flight.t >= 1) this.homing = null
    } else if (wing) {
      if (settle(wing, v, air, dt)) this.glide = null
    } else {
      clinging = climb(v, at, trunk, [-sin, cos], forward, dt)
      if (!clinging) stepVertical(v, Number(keys.has('Space')) - Number(sink), dt)
    }
    if (this.tumble.observe(v, clinging, !!hung || !!wing || !!flight)) tumbles.count++
    camera.position.y = EYE_HEIGHT + v.height
    // Measured before wrapping, so crossing a seam is not a 360 m stride.
    const speed = Math.hypot(x - from[0], y - from[1]) / dt
    const fall = Math.min(falling, v.velocity)
    this.tread(this.gait, this.ferry.footing(relief), v, { at, speed, fall, running }, dt)
    this.pace = speed
    instruments.glide = this.glide
    report(this.trolley, spans, at, v.height)
    instruments.wind = cell ? air : null
    meter(delta * 1000, performance.now() - begun)
  }
}

/** Walking as a system: under the loader and in play, not once the game is over. */
export function walking(walker: Walker, terrain: Terrain): System<RootState> {
  return {
    name: 'walking',
    phases: ['loading', 'playing'],
    update: ({ camera, clock }, delta) => walker.step(camera, clock.elapsedTime, delta, terrain),
  }
}
