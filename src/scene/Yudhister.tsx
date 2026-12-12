import { useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import type { Look } from '../street/crowdDemographics.ts'
import { Cutout } from './Cutout.tsx'
import { Paint } from '../rendering/Paint.tsx'
import { CHROMA } from '../chroma/gamut.ts'

const LOOK: Look = {
  origin: 'indian',
  skin: CHROMA.yudhister.skin,
  hair: 'long',
  hairColor: CHROMA.yudhister.hair,
  // Down to the hem of his sweater: the long model alone stops at the jaw.
  hairFall: 0.53,
  tracks: true,
  watchful: true,
  top: CHROMA.yudhister.shirt,
  bottom: CHROMA.yudhister.trousers,
  stature: 1,
}

const COVER = { width: 0.34, height: 0.46, thickness: 0.09 }
const WAKE = {
  width: 0.26,
  height: 0.39,
  thickness: 0.07,
  cloth: CHROMA.yudhister.wakeCloth,
  letters: CHROMA.yudhister.wakeLetters,
}

/** The cover of Grothendieck's Récoltes et Semailles, lettered by hand. */
function recoltes(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 296
  canvas.height = 400
  const pen = canvas.getContext('2d')
  if (pen) {
    pen.fillStyle = CHROMA.yudhister.recoltesPaper
    pen.fillRect(0, 0, canvas.width, canvas.height)
    pen.strokeStyle = CHROMA.yudhister.recoltesInk
    pen.lineWidth = 6
    pen.strokeRect(14, 14, canvas.width - 28, canvas.height - 28)
    pen.fillStyle = CHROMA.yudhister.recoltesInk
    pen.textAlign = 'center'
    pen.font = 'bold 44px Georgia, serif'
    ;['RÉCOLTES', 'ET', 'SEMAILLES'].forEach((word, i) => pen.fillText(word, 148, 120 + i * 56))
    pen.fillStyle = CHROMA.yudhister.recoltesAuthor
    pen.font = 'italic 24px Georgia, serif'
    pen.fillText('A. Grothendieck', 148, 330)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** Joyce's Finnegans Wake: a green cloth cover, lettered by hand, with a river line for the Liffey. */
function wake(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 240
  canvas.height = 360
  const pen = canvas.getContext('2d')
  if (pen) {
    pen.fillStyle = WAKE.cloth
    pen.fillRect(0, 0, canvas.width, canvas.height)
    pen.fillStyle = WAKE.letters
    pen.textAlign = 'center'
    pen.font = 'bold 40px Georgia, serif'
    pen.fillText('FINNEGANS', 120, 110, 220)
    pen.fillText('WAKE', 120, 160, 220)
    // The book opens mid-sentence on "riverrun"; a wavy line stands for it.
    pen.strokeStyle = WAKE.letters
    pen.lineWidth = 4
    pen.beginPath()
    for (let x = 30; x <= 210; x += 4) pen.lineTo(x, 210 + 7 * Math.sin(x / 12))
    pen.stroke()
    pen.font = 'italic 26px Georgia, serif'
    pen.fillText('James Joyce', 120, 300, 220)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

interface BookProps {
  size: { width: number; height: number; thickness: number }
  /** the board and page edges */
  body: string
  cover: CanvasTexture
  position: [number, number, number]
}

/** A book held upright at his side, the same cover on both faces so it reads from either side. */
function Book({ size, body, cover, position }: BookProps) {
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[size.width, size.thickness, size.height]} />
        <Paint color={body} />
      </mesh>
      {/* A plane turned a quarter about x faces -y with its top up; the second is the same, seen from the other side. */}
      {[0, Math.PI].map((turn) => (
        <group key={turn} rotation-z={turn}>
          <mesh position={[0, -size.thickness / 2 - 0.003, 0]} rotation-x={Math.PI / 2}>
            <planeGeometry args={[size.width, size.height]} />
            <Paint color={CHROMA.yudhister.coverTint} map={cover} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/**
 * Yudhister as a cutout: long black hair, teal shirt, sitting with a thick
 * textbook held up in his right hand and Finnegans Wake in his left. Sits at
 * the origin, facing +x, z up.
 */
export function Yudhister() {
  const covers = useMemo(() => ({ recoltes: recoltes(), wake: wake() }), [])
  return (
    <Cutout look={LOOK} seated speaker="yudhister">
      <Book
        size={COVER}
        body={CHROMA.yudhister.recoltesPaper}
        cover={covers.recoltes}
        position={[0.16, -0.46, 0.52]}
      />
      {/* Smaller, and held a little lower, as a paperback is. */}
      <Book size={WAKE} body={WAKE.cloth} cover={covers.wake} position={[0.16, 0.45, 0.47]} />
    </Cutout>
  )
}
