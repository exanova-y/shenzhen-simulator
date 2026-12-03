import { useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import type { Look } from '../street/looks.ts'
import { Cutout } from './Cutout.tsx'
import { Paint } from './Paint.tsx'

const LOOK: Look = {
  origin: 'indian',
  skin: '#b9794f',
  hair: 'long',
  hairColor: '#17120f',
  // Down to the hem of his sweater: the long model alone stops at the jaw.
  hairFall: 0.53,
  tracks: true,
  watchful: true,
  top: '#2f6f6a',
  bottom: '#2a2d36',
  stature: 1,
}

const COVER = { width: 0.34, height: 0.46, thickness: 0.09 }

/** The cover of Grothendieck's Récoltes et Semailles, lettered by hand. */
function cover(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 296
  canvas.height = 400
  const pen = canvas.getContext('2d')
  if (pen) {
    pen.fillStyle = '#f3ead2'
    pen.fillRect(0, 0, canvas.width, canvas.height)
    pen.strokeStyle = '#7a2e22'
    pen.lineWidth = 6
    pen.strokeRect(14, 14, canvas.width - 28, canvas.height - 28)
    pen.fillStyle = '#7a2e22'
    pen.textAlign = 'center'
    pen.font = 'bold 44px Georgia, serif'
    ;['RÉCOLTES', 'ET', 'SEMAILLES'].forEach((word, i) => pen.fillText(word, 148, 120 + i * 56))
    pen.fillStyle = '#2a2a2a'
    pen.font = 'italic 24px Georgia, serif'
    pen.fillText('A. Grothendieck', 148, 330)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/**
 * Yudhister as a cutout: long black hair, teal shirt, sitting with a thick
 * textbook held up in his right hand. Sits at the origin, facing +x, z up.
 */
export function Yudhister() {
  const title = useMemo(() => cover(), [])
  return (
    <Cutout look={LOOK} seated speaker="yudhister">
      {/* Held upright at his side, so both covers can be read in passing. */}
      <group position={[0.16, -0.46, 0.52]}>
        <mesh>
          <boxGeometry args={[COVER.width, COVER.thickness, COVER.height]} />
          <Paint color="#f3ead2" />
        </mesh>
        {/* A plane turned a quarter about x faces -y with its top up; the second is the same, seen from the other side. */}
        {[0, Math.PI].map((turn) => (
          <group key={turn} rotation-z={turn}>
            <mesh position={[0, -COVER.thickness / 2 - 0.003, 0]} rotation-x={Math.PI / 2}>
              <planeGeometry args={[COVER.width, COVER.height]} />
              <Paint color="#ffffff" map={title} />
            </mesh>
          </group>
        ))}
      </group>
    </Cutout>
  )
}
