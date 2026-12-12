/**
 * Sitting in a giant lotus (ink-v2): within reach of one, E sits the walker
 * down on its seed-pod seat, low among the petals; E again, a step or a jump
 * stands them up. Kept apart from walker.ts, which knows nothing of lotus:
 * this system runs after the walk and puts the eye back on the seat, so
 * whatever the walk did that frame comes to nothing. No React.
 */
import type { RootState } from '@react-three/fiber'
import type { System } from '../gameState.ts'
import { SEAT_TOP, type Disc } from '../street/lagoon.ts'
import { physical } from './keyboard.ts'
import { variantAt } from '../street/alternation.ts'

const SEATED_EYE = 0.9 // metres above the seat: sitting cross-legged
const REACH = 1.2 // metres beyond the flower's rim from which E still sits down
const RISE = ['KeyE', 'KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space']

type Listener = () => void

/** Which lotus is within reach and which one is sat in; read by the prompt (LotusPrompt.tsx). */
export const perch = {
  near: null as Disc | null,
  seat: null as Disc | null,
  listeners: new Set<Listener>(),
  subscribe(listener: Listener) {
    perch.listeners.add(listener)
    return () => void perch.listeners.delete(listener)
  },
  set(near: Disc | null, seat: Disc | null) {
    if (near === perch.near && seat === perch.seat) return
    Object.assign(perch, { near, seat })
    perch.listeners.forEach((listener) => listener())
  },
}

/** The lotus within reach of `at`, if the walker's own street is the flooded one. */
function within(lotuses: Disc[], [x, y]: [number, number]): Disc | null {
  if (variantAt(0) !== 'flooded') return null
  return (
    lotuses.find((l) => Math.hypot(l.center[0] - x, l.center[1] - y) < l.radius + REACH) ?? null
  )
}

// Capture phase and before the walk controls, so the E that sits down does not also grab a cable.
function onKey(event: KeyboardEvent) {
  if (event.repeat || event.metaKey || event.ctrlKey) return
  if (event.target instanceof HTMLInputElement) return
  const code = physical(event)
  if (perch.seat && RISE.includes(code)) {
    event.stopImmediatePropagation()
    perch.set(perch.near, null)
  } else if (code === 'KeyE' && perch.near) {
    event.stopImmediatePropagation()
    perch.set(perch.near, perch.near)
  }
}

/** The lotus seats as a system: watches for one within reach, and holds a seated walker on it. */
export function perching(lotuses: Disc[]): System<RootState> {
  window.addEventListener('keydown', onKey, true)
  return {
    name: 'perching',
    phases: ['playing'],
    update: ({ camera }) => {
      const at: [number, number] = [camera.position.x, -camera.position.z]
      const seat = perch.seat
      perch.set(seat ?? within(lotuses, at), seat)
      if (!seat) return
      // Street y north is three.js −z.
      camera.position.set(seat.center[0], SEAT_TOP + SEATED_EYE, -seat.center[1])
    },
    dispose: () => {
      window.removeEventListener('keydown', onKey, true)
      perch.set(null, null)
    },
  }
}
