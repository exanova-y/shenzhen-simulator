import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Color, MeshBasicMaterial } from 'three'
import type { Group } from 'three'
import { onAir } from '../acoustics/onair.ts'
import { telemetry } from '../acoustics/telemetry.ts'
import { CHROMA } from '../chroma/gamut.ts'

const RING = 0.9 // radius round the cabinet's foot
const SPIN = 1.5 // rad/s, so the ring reads as live rather than as street furniture
// Green: the player is producing the song. Amber: a song is due but silent
// (loading, or blocked by the browser's autoplay rule until a click).
const PLAYING = new Color(CHROMA.playing.playing)
const SILENT = new Color(CHROMA.playing.silent)

/**
 * Debugging aid: a ring spinning on the paving round the store loudspeaker
 * the walker is hearing (or should be), coloured by whether the player
 * is actually producing it. Nothing shows when no speaker is in
 * reach. Drawn in street coordinates (x east, y north, z up).
 */
export function Playing() {
  const marker = useRef<Group>(null)
  const ring = useRef<Group>(null)
  const paint = useMemo(
    () =>
      new MeshBasicMaterial({ color: SILENT, transparent: true, opacity: 0.75, toneMapped: false }),
    [],
  )

  useFrame((_, delta) => {
    const group = marker.current
    if (!group) return
    const cue = telemetry.speaker
    group.visible = !!cue
    if (!cue) return
    group.position.set(cue.where[0], cue.where[1], 0)
    paint.color.copy(onAir.sounding ? PLAYING : SILENT)
    if (ring.current) ring.current.rotation.z += SPIN * Math.min(delta, 0.1)
  })

  return (
    <group ref={marker} visible={false}>
      <group ref={ring} position-z={0.05}>
        <mesh material={paint}>
          <torusGeometry args={[RING, 0.04, 6, 24, Math.PI * 1.6]} />
        </mesh>
      </group>
    </group>
  )
}
