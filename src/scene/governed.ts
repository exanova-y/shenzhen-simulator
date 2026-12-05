// The page's one governor, outside React: <Canvas dpr> resets the ratio to its
// prop on every re-render, so the prop must read this, and a remount (leaving
// walk mode) should not start the search over. Kept apart from governor.ts,
// which tests load without a window.
import { PHOTOREAL } from '../rendering/regime.ts'
import { throttle } from './governor.ts'

// Photoreal is pinned at 1×: TRAA smooths the edges the ink lines needed 2×
// for. It used to range ½–1×, but frames there sit over budget, so the
// governor hunted: sharp, then a soft quarter-pixel frame every few seconds,
// each change also resizing the G-buffer and dropping TRAA's history. A
// steady image at a floating frame rate reads better than that pulse.
export const governed = PHOTOREAL
  ? { ...throttle(1), dpr: 1, floor: 1, ceiling: 1 }
  : throttle(window.devicePixelRatio)
