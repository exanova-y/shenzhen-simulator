import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import { governed as state } from './governed.ts'
import { regulate } from './governor.ts'
import { workload } from './workload.ts'

// A frame this long is a stall (a hidden tab, a shader compiling), not load.
const STALL = 100 // ms

/** Holds the frame rate near 60 fps by changing the canvas's pixel ratio once a second. */
export function Governor() {
  const setDpr = useThree((three) => three.setDpr)
  const second = useRef({ elapsed: 0, sum: 0, count: 0 })

  useFrame((_, delta) => {
    const ms = delta * 1000
    workload.dpr = state.dpr
    if (ms > STALL) return
    const s = second.current
    s.elapsed += ms
    s.sum += ms
    s.count += 1
    if (s.elapsed < 1000) return
    const before = state.dpr
    if (regulate(state, s.sum / s.count) !== before) setDpr(state.dpr)
    Object.assign(s, { elapsed: 0, sum: 0, count: 0 })
  })

  return null
}
