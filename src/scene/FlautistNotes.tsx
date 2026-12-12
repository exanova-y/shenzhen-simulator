import { Billboard } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import type { Group } from 'three'
import { cutout } from './bubble.ts'
import { CHROMA } from '../chroma/gamut.ts'

const INK = CHROMA.flautistNotes.ink
const GLYPHS = ['♪', '♫', '♩']
const RISE = 0.9 // metres climbed by a note before it is gone
const LIFE = 3.2 // seconds each note takes to rise and fade
const SIZE = 0.22 // metres across

function glyph(text: string): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const pen = canvas.getContext('2d')
  if (pen) {
    pen.font = 'bold 104px "Apple Symbols", "Segoe UI Symbol", serif'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    // A paper-white rim, so the note reads against dark paving and pale sky alike.
    pen.lineWidth = 14
    pen.strokeStyle = CHROMA.flautistNotes.rim
    pen.strokeText(text, 64, 70)
    pen.fillStyle = INK
    pen.fillText(text, 64, 70)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/**
 * Notes drifting up from the end of a flute, each rising, wavering and shrinking away
 * in turn: the cartoon sign that someone is playing. In the parent's frame, z up.
 */
export function Notes({ from }: { from: [number, number, number] }) {
  const art = useMemo(
    () =>
      GLYPHS.map((text) => {
        const texture = glyph(text)
        return { texture, ink: cutout(texture) }
      }),
    [],
  )
  useEffect(
    () => () =>
      art.forEach(({ texture, ink }) => {
        texture.dispose()
        ink.dispose()
      }),
    [art],
  )
  const notes = useRef<(Group | null)[]>([])

  useFrame(({ clock }) => {
    notes.current.forEach((note, i) => {
      if (!note) return
      const age = (clock.elapsedTime / LIFE + i / GLYPHS.length) % 1
      note.position.set(0.12 * Math.sin(age * 7 + i), -0.25 * age, RISE * age)
      note.scale.setScalar(Math.max(0.001, Math.sin(Math.PI * age)))
    })
  })

  return (
    <group position={from}>
      {art.map(({ texture, ink }, i) => (
        <group key={i} ref={(g) => void (notes.current[i] = g)}>
          <Billboard>
            <mesh renderOrder={1} userData={{ inkMaterial: ink }}>
              <planeGeometry args={[SIZE, SIZE]} />
              <meshBasicMaterial map={texture} alphaTest={0.5} toneMapped={false} />
            </mesh>
          </Billboard>
        </group>
      ))}
    </group>
  )
}
