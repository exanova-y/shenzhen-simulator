import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { ReactNode } from 'react'
import type { Group, Mesh } from 'three'
import { PER_CHAR } from '../street/timeline.ts'
import type { Speaker } from '../street/timeline.ts'
import { said } from '../street/voice.ts'
import { MOUTH, skin } from './figure.ts'
import { Paint } from '../rendering/Paint.tsx'
import { CHROMA } from '../chroma/gamut.ts'

const INK = CHROMA.flautistArticulations.ink
const VOWELS = /[aeiouy]/i
const LETTER = /[a-z]/i
// How far the jaw drops for each kind of sound, as a fraction of fully open.
const OPEN = { vowel: 1, consonant: 0.35, gap: 0 }
const RATE = 22 // 1/s; the jaw cannot snap, so letters blur into syllables
const HEIGHT = 0.06 // metres; the mouth's height fully open, half the width

/** How open the mouth wants to be for the letter being said `elapsed` seconds into `text`. */
function aperture(text: string, elapsed: number): number {
  const letter = text[Math.floor(elapsed / PER_CHAR)]
  if (!letter) return OPEN.gap
  if (VOWELS.test(letter)) return OPEN.vowel
  return LETTER.test(letter) ? OPEN.consonant : OPEN.gap
}

/**
 * The mouth while speaking. The resting mouth (children) is swapped for a dark
 * oval that opens on vowels and closes between words, following the line being
 * spoken letter by letter. Silent figures keep the resting mouth.
 */
export function Articulation({ speaker, children }: { speaker?: Speaker; children: ReactNode }) {
  const rest = useRef<Group>(null)
  const open = useRef<Mesh>(null)
  const jaw = useRef(0)

  useFrame(({ clock }, delta) => {
    if (!speaker || !rest.current || !open.current) return
    const now = said(speaker, clock.elapsedTime)
    const target = now ? aperture(now.text, now.elapsed) : 0
    jaw.current += (target - jaw.current) * (1 - Math.exp(-RATE * Math.min(delta, 0.1)))
    const talking = jaw.current > 0.05
    rest.current.visible = !talking
    open.current.visible = talking
    open.current.scale.z = Math.max(0.01, jaw.current) * HEIGHT
  })

  return (
    <>
      <group ref={rest}>{children}</group>
      {speaker && (
        <mesh
          ref={open}
          visible={false}
          position={[skin(0, MOUTH.z) + 0.01, 0, MOUTH.z]}
          scale={[0.02, MOUTH.width / 2, 0.01]}
        >
          <sphereGeometry args={[1, 16, 8]} />
          <Paint color={INK} />
        </mesh>
      )}
    </>
  )
}
