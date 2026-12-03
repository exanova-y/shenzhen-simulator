import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { immersed, listen } from '../acoustics/cues.ts'
import { field, level } from '../acoustics/field.ts'
import { Mixer } from '../acoustics/mixer.ts'
import type { Street } from '../street/types.ts'

const CLIPS = { leaves: '/sounds/leaves.mp3' } as const
// A wading stride: quieter than any plunge.
const WADE = 0.35

/**
 * Rustling leaves around the walker, louder as they come near; footsteps in
 * the sound of what is underfoot while walking; splashes on entering or wading
 * through water, where the leaves fall silent. Standing still is silent, and so is still water.
 */
export function Soundscape({ street, muted }: { street: Street; muted: boolean }) {
  const sources = useMemo(() => field(street), [street])
  const mixer = useRef<Mixer>(null)

  useEffect(() => {
    const mix = new Mixer()
    mixer.current = mix
    for (const [voice, url] of Object.entries(CLIPS)) {
      mix.play(voice as keyof typeof CLIPS, url).catch((error: unknown) => {
        // A missing or undecodable clip leaves the street silent, not broken.
        console.warn(`sound ${url} did not load`, error)
      })
    }
    const unlisten = listen((cue) => {
      if (cue.kind === 'plunge') mix.splash(cue.strength)
      else if (cue.footing === 'water') mix.splash(WADE)
      else mix.footstep(cue.footing)
    })
    const wake = () => mix.resume()
    window.addEventListener('pointerdown', wake)
    window.addEventListener('keydown', wake)
    return () => {
      window.removeEventListener('pointerdown', wake)
      window.removeEventListener('keydown', wake)
      unlisten()
      mix.close()
      mixer.current = null
    }
  }, [])

  useEffect(() => mixer.current?.mute(muted), [muted])

  useFrame(({ camera }) => {
    const mix = mixer.current
    if (!mix) return
    // Street axes: x east, y north = −z. Yaw 0 faces north; three.js turns
    // counter-clockwise, the compass clockwise.
    const listener: [number, number] = [camera.position.x, -camera.position.z]
    const heading = -camera.rotation.y
    // In the river the trees fall silent: only the water is heard there.
    const leaves = level(sources, 'leaves', listener, heading)
    mix.set('leaves', immersed() ? { ...leaves, gain: 0 } : leaves)
  })

  return null
}
