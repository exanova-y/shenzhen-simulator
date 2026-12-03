import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { field, level } from '../acoustics/field.ts'
import { Mixer } from '../acoustics/mixer.ts'
import type { Street } from '../street/types.ts'

const CLIPS = { water: '/sounds/water.mp3', leaves: '/sounds/leaves.mp3' } as const

/** Water and rustling leaves around the walker, louder as they come near. */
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
    const wake = () => mix.resume()
    window.addEventListener('pointerdown', wake)
    window.addEventListener('keydown', wake)
    return () => {
      window.removeEventListener('pointerdown', wake)
      window.removeEventListener('keydown', wake)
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
    mix.set('water', level(sources, 'water', listener, heading))
    mix.set('leaves', level(sources, 'leaves', listener, heading))
  })

  return null
}
