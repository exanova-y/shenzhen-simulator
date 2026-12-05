import type { RootState } from '@react-three/fiber'
import type { System } from '../gameState.ts'
import { frameCost } from './frameCost.ts'
import { regulate, throttle } from './pixelRatioGovernor.ts'
import { PHOTOREAL } from './regime.ts'

// The page's one governor, outside React: <Canvas dpr> resets the ratio to its
// prop on every re-render, so the prop must read this, and a remount (leaving
// walk mode) should not start the search over. Kept apart from
// pixelRatioGovernor.ts, which tests load without a window.

// Photoreal is pinned at 1×: TRAA smooths the edges the ink lines needed 2×
// for. It used to range ½–1×, but frames there sit over budget, so the
// governor hunted: sharp, then a soft quarter-pixel frame every few seconds,
// each change also resizing the G-buffer and dropping TRAA's history. A
// steady image at a floating frame rate reads better than that pulse.
export const governed = PHOTOREAL
  ? { ...throttle(1), dpr: 1, floor: 1, ceiling: 1 }
  : throttle(window.devicePixelRatio)

// A frame this long is a stall (a hidden tab, a shader compiling), not load.
const STALL = 100 // ms

const second = { elapsed: 0, sum: 0, count: 0 }

/** Holds the frame rate near 60 fps by changing the canvas's pixel ratio once a second. */
export const pixelRatio: System<RootState> = {
  name: 'pixel ratio governor',
  phases: 'always',
  update({ setDpr }, delta) {
    const ms = delta * 1000
    frameCost.dpr = governed.dpr
    if (ms > STALL) return
    second.elapsed += ms
    second.sum += ms
    second.count += 1
    if (second.elapsed < 1000) return
    const before = governed.dpr
    if (regulate(governed, second.sum / second.count) !== before) setDpr(governed.dpr)
    Object.assign(second, { elapsed: 0, sum: 0, count: 0 })
  },
  // A remount starts the second over, as the component's own count did.
  dispose: () => void Object.assign(second, { elapsed: 0, sum: 0, count: 0 }),
}
