import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { footfall } from '../acoustics/footfall.ts'
import type { Relief } from '../physics/collision.ts'
import { confine, type Cell } from '../physics/torus.ts'
import { Gait } from '../physics/gait.ts'
import type { Throng } from '../physics/throng.ts'
import { clip, report, ride, type Ride } from '../physics/trolley.ts'
import type { Span } from '../street/ropeway.ts'
import type { Extent } from '../street/site.ts'
import { climb } from '../physics/climb.ts'
import { Tumble, tumbles } from '../physics/tumble.ts'
import { useDragLook } from './dragLook.ts'
import { axis, physical } from './keyboard.ts'
import { EYE_HEIGHT, useResume } from './resume.ts'
import { Ferry } from './ferry.ts'
import { DoubleTap, grounded, jump, stepVertical, toggleFlight } from '../physics/motion.ts'
import type { Vertical } from '../physics/motion.ts'
import type { Glide } from '../physics/aerofoil.ts'
import { fold, instruments, meter, settle, soar, wingTap } from '../physics/flight.ts'
import { Wind } from '../physics/wind.ts'

const WALK_SPEED = 6 // m/s; brisk, so 300 m takes under a minute
const RUN_FACTOR = 4
const TURN_SPEED = 1.6 // rad/s
const MAX_PITCH = Math.PI / 2 - 0.05

/**
 * First-person walk: W/S forward and back, A/D sidestep, arrow keys or a mouse
 * drag turn the head, Shift or a double-tapped W runs. Space jumps; a double-tapped
 * Space toggles flight, in which Space rises and Shift sinks. On a torus, a
 * double tap in the air (or off a run) spreads a wing instead of dropping
 * (flight.ts wingTap): it pitches with the gaze, banks toward it, S is the airbrake. W into a tree trunk
 * climbs it, S climbs down, and letting go of both holds on. E catches a zipline
 * within reach (trolley.ts): S brakes, E or Space lets go. The walker collides
 * with the relief, stands on whatever is underfoot and is kept on the slab, or
 * on a torus crosses its edges.
 */
interface WalkControlsProps {
  extent: Extent
  relief: Relief
  /** the pedestrians, whose bodies stop the walker */
  throng: Throng
  /** on a torus, its cell: walking off one edge enters at the opposite edge */
  cell: Cell | null
  /** ziplines between roofs */
  spans: Span[]
}

export function WalkControls({ extent, relief, throng, cell, spans }: WalkControlsProps) {
  const get = useThree((state) => state.get)
  const held = useRef(new Set<string>())
  const yaw = useRef(0)
  const pitch = useRef(0)
  const vertical = useRef<Vertical>({ height: 0, velocity: 0, flying: false, floor: 0 })
  // Held W after a double tap runs until W is released.
  const sprint = useRef(false)
  const gait = useRef(new Gait())
  const glide = useRef<Glide | null>(null)
  // Horizontal speed last frame: the ground speed a wing launches with.
  const pace = useRef(0)
  const fromGround = useRef(true)
  const trolley = useRef<Ride | null>(null)
  const wind = useRef(new Wind())
  const tumble = useRef(new Tumble())
  const ferry = useRef(new Ferry())

  useResume(extent, yaw, pitch)

  useEffect(() => {
    const keys = held.current
    const taps = new DoubleTap()
    // Arrow keys and Space would otherwise scroll the page, and Space would press a focused HUD button.
    const swallow = (event: KeyboardEvent, code: string) => {
      if (code.startsWith('Arrow') || code === 'Space') event.preventDefault()
    }
    const down = (event: KeyboardEvent) => {
      const code = physical(event)
      swallow(event, code)
      keys.add(code)
      if (event.repeat) return
      const double = taps.press(code, event.timeStamp)
      if (code === 'KeyW' && double) sprint.current = true
      const hung = trolley.current
      if (code === 'KeyE' || (hung && code === 'Space')) {
        const { x, z } = get().camera.position
        trolley.current = hung ? null : clip(spans, [x, -z], vertical.current.height)
        // Hands on the cable: the wing folds; let go, and a double tap may spread it again.
        if (trolley.current) glide.current = null
        fromGround.current = false
        return
      }
      if (code !== 'Space') return
      const v = vertical.current
      if (!double) {
        // Whether this tap left the ground, which decides what a second tap does.
        fromGround.current = grounded(v)
        jump(v)
      } else if (!cell) toggleFlight(v)
      else glide.current = wingTap(glide.current, v, fromGround.current, pace.current, yaw.current)
    }
    const up = (event: KeyboardEvent) => {
      const code = physical(event)
      swallow(event, code)
      keys.delete(code)
      if (code === 'KeyW') sprint.current = false
    }
    // A key released while the window is unfocused never sends keyup.
    const clear = () => {
      keys.clear()
      sprint.current = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
    }
  }, [cell, spans, get])

  useDragLook(yaw, pitch)

  useFrame(({ camera, clock }, delta) => {
    const begun = performance.now()
    const keys = held.current
    // Leaving the torus mid-glide folds the wing; the plain slab has powered flight only.
    if (!cell && glide.current) {
      fold(glide.current, vertical.current)
      glide.current = null
    }
    // Cap the step so a stalled tab does not teleport the walker.
    const dt = Math.min(delta, 0.1)
    ferry.current.carry(camera.position, vertical.current, clock.elapsedTime)

    yaw.current += axis(keys, 'ArrowLeft', 'ArrowRight') * TURN_SPEED * dt
    pitch.current += axis(keys, 'ArrowUp', 'ArrowDown') * TURN_SPEED * dt
    pitch.current = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch.current))
    camera.rotation.set(pitch.current, yaw.current, 0)

    const forward = axis(keys, 'KeyW', 'KeyS')
    const right = axis(keys, 'KeyD', 'KeyA')
    const shift = keys.has('ShiftLeft') || keys.has('ShiftRight')
    const flying = vertical.current.flying
    // While flying, Shift sinks instead of running.
    const running = sprint.current || (shift && !flying)
    const step = WALK_SPEED * (running ? RUN_FACTOR : 1) * dt
    const sin = Math.sin(yaw.current)
    const cos = Math.cos(yaw.current)
    // Street coordinates are x east, y north; three.js has north at −z.
    const east = (-sin * forward + cos * right) * step
    const north = (cos * forward + sin * right) * step
    const v = vertical.current
    const from: [number, number] = [camera.position.x, -camera.position.z]
    const agents = throng.agents.map((a) => a.position)
    const wing = glide.current
    // The wind blows on whether or not anyone is flying, so it is never stale.
    const air = wind.current.step(dt)
    const view = { pitch: pitch.current, yaw: yaw.current, brake: forward < 0 }
    const hung = trolley.current
    const [x, y] = hung
      ? ride(hung, v, forward < 0, dt)
      : wing
        ? soar(wing, v, from, relief, agents, view, air, dt)
        : ferry.current.walk(from, relief, [east, north], agents, v.height)
    const at = confine([x, y], extent, cell)
    camera.position.x = at[0]
    camera.position.z = -at[1]
    v.floor = ferry.current.floor(at, v.height, relief.floor(at, v.height))
    // Landing on the canal bed in the same frame zeroes the velocity, so keep the speed before it.
    const falling = v.velocity
    const trunk = relief.grip(at, v.height)
    let clinging = false
    if (hung) {
      // The arrester has stopped the trolley at the low mast: step off onto the roof.
      if (hung.t >= 1) trolley.current = null
    } else if (wing) {
      if (settle(wing, v, air, dt)) glide.current = null
    } else {
      clinging = climb(v, at, trunk, [-sin, cos], forward, dt)
      if (!clinging) stepVertical(v, Number(keys.has('Space')) - Number(shift), dt)
    }
    if (tumble.current.observe(v, clinging, !!hung || !!wing)) tumbles.count++
    camera.position.y = EYE_HEIGHT + v.height
    // Measured before wrapping, so crossing a seam is not a 360 m stride.
    const speed = Math.hypot(x - from[0], y - from[1]) / dt
    const fall = Math.min(falling, v.velocity)
    footfall(gait.current, ferry.current.footing(relief), v, { at, speed, fall, running }, dt)
    pace.current = speed
    instruments.glide = glide.current
    report(trolley.current, spans, at, v.height)
    instruments.wind = cell ? air : null
    meter(delta * 1000, performance.now() - begun)
  })

  return null
}
