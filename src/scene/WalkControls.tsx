import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type { PerspectiveCamera } from 'three'
import { emit, immerse } from '../acoustics/cues.ts'
import type { Relief } from '../physics/collision.ts'
import { keepClear } from '../physics/contact.ts'
import { confine } from '../physics/torus.ts'
import { Gait } from '../physics/gait.ts'
import type { Throng } from '../physics/throng.ts'
import type { Extent } from '../street/site.ts'
import {
  DoubleTap,
  grounded,
  jump,
  stepVertical,
  toggleFlight,
  type Vertical,
} from '../physics/motion.ts'

const EYE_HEIGHT = 1.7 // metres
const WALK_SPEED = 6 // m/s; brisk, so 300 m takes under a minute
const RUN_FACTOR = 4
const TURN_SPEED = 1.6 // rad/s
const MAX_PITCH = Math.PI / 2 - 0.05
// On the mall centreline near its south end: metres east and south of the site centre.
// East of the centreline, on the path between the canal and the planters.
const START = { east: 9.5, south: 140 }
const DRAG_SPEED = 0.004 // rad per pixel

/**
 * The physical key, as event.code names it. Some input methods and remote or
 * virtual keyboards leave code empty, which would silently drop the key, so
 * rebuild it from the character then.
 */
function physical(event: KeyboardEvent): string {
  if (event.code && event.code !== 'Unidentified') return event.code
  if (/^[a-z]$/i.test(event.key)) return `Key${event.key.toUpperCase()}`
  return event.key === ' ' ? 'Space' : event.key
}

/** +1, −1 or 0 depending on which of two keys is held. */
function axis(held: Set<string>, positive: string, negative: string): number {
  return Number(held.has(positive)) - Number(held.has(negative))
}

/**
 * First-person walk: W/S forward and back, A/D sidestep, arrow keys or a mouse
 * drag turn the head, Shift or a double-tapped W runs. Space jumps; a double-tapped
 * Space toggles flight, in which Space rises and Shift sinks. The walker collides
 * with the relief, stands on whatever is underfoot and is kept on the slab, or
 * on a torus crosses its edges.
 */
interface WalkControlsProps {
  extent: Extent
  relief: Relief
  /** the pedestrians, whose bodies stop the walker */
  throng: Throng
  /** walking off one edge of the slab enters it at the opposite edge */
  torus: boolean
}

export function WalkControls({ extent, relief, throng, torus }: WalkControlsProps) {
  const get = useThree((state) => state.get)
  const held = useRef(new Set<string>())
  const yaw = useRef(0)
  const pitch = useRef(0)
  const vertical = useRef<Vertical>({ height: 0, velocity: 0, flying: false, floor: 0 })
  // Held W after a double tap runs until W is released.
  const sprint = useRef(false)
  const gait = useRef(new Gait())

  useEffect(() => {
    const camera = get().camera as PerspectiveCamera
    // Start at the south end of the mall facing north, as in the reference photo.
    camera.position.set(START.east, EYE_HEIGHT, START.south)
    camera.rotation.order = 'YXZ'
    camera.fov = 70
    camera.near = 0.2
    camera.updateProjectionMatrix()
  }, [get])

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
      if (code === 'Space') {
        if (double) toggleFlight(vertical.current)
        else jump(vertical.current)
      }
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
  }, [])

  useEffect(() => {
    const canvas = get().gl.domElement
    const drag = (event: PointerEvent) => {
      if (!canvas.hasPointerCapture(event.pointerId)) return
      // The head follows the pointer, as in a first-person game: drag right to look right, up to look up.
      yaw.current -= event.movementX * DRAG_SPEED
      pitch.current -= event.movementY * DRAG_SPEED
    }
    const grab = (event: PointerEvent) => {
      canvas.setPointerCapture(event.pointerId)
      canvas.style.cursor = 'grabbing'
    }
    const release = () => (canvas.style.cursor = 'grab')
    canvas.style.cursor = 'grab'
    canvas.addEventListener('pointerdown', grab)
    canvas.addEventListener('pointermove', drag)
    canvas.addEventListener('pointerup', release)
    canvas.addEventListener('pointercancel', release)
    return () => {
      canvas.style.cursor = ''
      canvas.removeEventListener('pointerdown', grab)
      canvas.removeEventListener('pointermove', drag)
      canvas.removeEventListener('pointerup', release)
      canvas.removeEventListener('pointercancel', release)
    }
  }, [get])

  useFrame(({ camera }, delta) => {
    const keys = held.current
    // Cap the step so a stalled tab does not teleport the walker.
    const dt = Math.min(delta, 0.1)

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
    const [x, y] = keepClear(
      from,
      relief.slide(from, east, north, v.height),
      throng.agents.map((a) => a.position),
      v.height,
    )
    camera.position.x = confine(x, extent.width, torus)
    camera.position.z = -confine(y, extent.length, torus)
    v.floor = relief.floor([camera.position.x, -camera.position.z], v.height)
    // Landing on the canal bed in the same frame zeroes the velocity, so keep the speed before it.
    const falling = v.velocity
    stepVertical(v, Number(keys.has('Space')) - Number(shift), dt)
    camera.position.y = EYE_HEIGHT + v.height
    const at: [number, number] = [camera.position.x, -camera.position.z]
    const speed = Math.hypot(at[0] - from[0], at[1] - from[1]) / dt
    const footing = relief.wet(at, v.height)
      ? 'water'
      : grounded(v)
        ? relief.material(at, v.floor)
        : null
    const fall = Math.min(falling, v.velocity)
    const cue = gait.current.step({ footing, speed, fall, running }, dt)
    if (cue) emit(cue)
    immerse(footing === 'water')
  })

  return null
}
