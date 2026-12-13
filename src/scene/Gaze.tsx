import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { Vector3 } from 'three'
import type { Group } from 'three'
import { FACE } from './figure.ts'

// Figure metres (stature 1). The head turns about the neck, not its own centre.
const NECK = 0.8
const MAX_YAW = 0.6 // rad, about 35°: a glance over, not an owl's turn
const MAX_PITCH = 0.25
const BEHIND = 1.9 // rad; someone further round than this is out of sight
const RANGE = 12 // metres; beyond this the viewer is just part of the street
const PERIOD = 7 // seconds; each glance cycle: a look, then attention elsewhere
const LOOKING = 0.45 // fraction of the cycle spent looking
const EASE = 4 // 1/s; how quickly the head settles on its target

/**
 * A tracker holds the viewer the whole time they are in range, so the turn is
 * wider (a seated person twists the neck further to keep someone in view) and
 * the range longer. Past the limit the head stays at the stop on the viewer's
 * side rather than snapping forward, as a real neck would.
 */
const TRACK = { maxYaw: 1.2, maxPitch: 0.35, range: 25, ease: 3 }
// Being bumped is a quick look round, not a slow settle.
const STARTLE = { ...TRACK, ease: 9 }
const GLANCE = { maxYaw: MAX_YAW, maxPitch: MAX_PITCH, range: RANGE, ease: EASE }
// Looking round after walking into someone: the head sweeps side to side, chin up off the phone.
const SCAN = { yaw: 0.9, sweep: 1.1, ease: 9 } // rad either side, seconds per sweep, 1/s

interface GazeProps {
  /** glance: now and then; track: continuously; omitted: the head stays still. */
  mode?: 'glance' | 'track'
  /** Clock time until which the head turns to the viewer whatever the mode, e.g. after a bump. */
  heed?: () => number
  /** Clock time until which the head sweeps round, looking for what was hit, e.g. after walking into someone. */
  scan?: () => number
  /** A point in the world to turn to whatever else is going on, e.g. a friend keeling over; null when there is none. */
  toward?: () => Vector3 | null
  /** rad; how far the head hangs when not looking at anyone (+ tips the face down, e.g. over a phone) */
  bow?: number
  /** metres; how near the viewer must be to be looked at, in place of the mode's own */
  range?: number
  /** Given to share the head's pivot, e.g. with hair hanging below it. */
  pivot?: RefObject<Group | null>
  children: ReactNode
}

/**
 * The head's pivot. A figure that glances turns its head (not its body)
 * towards the viewer when they come near, holds it a few seconds, looks away,
 * and does it again a while later. Each figure keeps its own rhythm. A figure
 * that tracks keeps its head on the viewer for as long as they are in range.
 * Anyone bumped looks round at the viewer for a moment, whatever their habit.
 */
export function Gaze(props: GazeProps) {
  const { mode, heed, scan, toward, range, bow = 0, pivot: shared, children } = props
  const own = useRef<Group>(null)
  const head = shared ?? own
  const viewer = useMemo(() => new Vector3(), [])
  const seen = useMemo(() => new Vector3(), [])
  // Rhythm offset, so figures that pass together do not turn in unison.
  const [phase] = useState(() => Math.random() * PERIOD)

  useFrame(({ camera, clock }, delta) => {
    const pivot = head.current
    // Figures that can be bumped keep running, so a head turned by a bump comes back.
    if ((!mode && !heed && !scan && !toward) || !pivot?.parent) return
    // Something beside them to look at comes before the viewer.
    const aside = toward?.() ?? null
    if (scan && clock.elapsedTime < scan()) {
      const k = 1 - Math.exp(-SCAN.ease * Math.min(delta, 0.1))
      const yaw = SCAN.yaw * Math.sin((2 * Math.PI * (clock.elapsedTime + phase)) / SCAN.sweep)
      pivot.rotation.z += (yaw - pivot.rotation.z) * k
      pivot.rotation.y += (0 - pivot.rotation.y) * k
      return
    }
    const startled = aside !== null || (heed !== undefined && clock.elapsedTime < heed())
    const tracking = startled || mode === 'track'
    const limit = startled ? STARTLE : tracking ? TRACK : GLANCE
    let yaw = 0
    let pitch = bow
    const near =
      aside !== null ||
      pivot.getWorldPosition(seen).distanceTo(camera.position) < (range ?? limit.range)
    const attentive =
      tracking || (mode === 'glance' && (clock.elapsedTime + phase) % PERIOD < PERIOD * LOOKING)
    if (near && attentive) {
      // The camera in the neck's frame: x ahead, y left, z up from the neck.
      pivot.parent.worldToLocal(viewer.copy(aside ?? camera.position))
      const bearing = Math.atan2(viewer.y, viewer.x)
      if (tracking || Math.abs(bearing) < BEHIND) {
        yaw = Math.max(-limit.maxYaw, Math.min(limit.maxYaw, bearing))
        // A positive turn about y tips the face down, so looking up is negative.
        const rise = Math.atan2(viewer.z - (FACE.z - NECK), Math.hypot(viewer.x, viewer.y))
        pitch = Math.max(-limit.maxPitch, Math.min(limit.maxPitch, -rise))
      }
    }
    const k = 1 - Math.exp(-limit.ease * Math.min(delta, 0.1))
    pivot.rotation.z += (yaw - pivot.rotation.z) * k
    pivot.rotation.y += (pitch - pivot.rotation.y) * k
  })

  return (
    <group position-z={NECK}>
      {/* ZYX: turn first, then nod about the turned axis. */}
      <group ref={head} rotation-order="ZYX">
        <group position-z={-NECK}>{children}</group>
      </group>
    </group>
  )
}
