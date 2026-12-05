import { useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import type { Look } from '../street/crowdDemographics.ts'
import { Cutout } from './Cutout.tsx'
import { Paint } from '../rendering/Paint.tsx'

const UPRIGHT = Math.PI / 2
const KNIT = '#d6c49c'
const RIB = '#b9a57c'
const SCARF = '#8e9196'
const NAVY = '#1d2b4f'
const BOOK = { thickness: 0.07, width: 0.26, height: 0.34 }

/** The cover of Yegor Gaidar's Гибель империи (Collapse of an Empire), a Russian economic history. */
function cover(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 260
  canvas.height = 340
  const pen = canvas.getContext('2d')
  if (pen) {
    pen.fillStyle = NAVY
    pen.fillRect(0, 0, canvas.width, canvas.height)
    pen.fillStyle = '#f2f2ee'
    pen.textAlign = 'center'
    pen.font = '22px Helvetica, Arial, sans-serif'
    pen.fillText('ЕГОР ГАЙДАР', 130, 70, 230)
    pen.font = 'bold 40px Helvetica, Arial, sans-serif'
    pen.fillText('ГИБЕЛЬ', 130, 158, 230)
    pen.fillText('ИМПЕРИИ', 130, 206, 230)
    pen.fillStyle = '#e9b44c'
    pen.fillRect(40, 232, 180, 6)
    pen.font = '17px Helvetica, Arial, sans-serif'
    pen.fillText('УРОКИ ДЛЯ', 130, 268, 230)
    pen.fillText('СОВРЕМЕННОЙ РОССИИ', 130, 290, 230)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

const LOOK: Look = {
  origin: 'russian',
  skin: '#f2cdb4',
  // Cropped close and blond, as he usually wears it.
  hair: 'crop',
  hairColor: '#d9b46a',
  glasses: 'round',
  tracks: true,
  watchful: true,
  top: KNIT,
  bottom: '#3b4a6b',
  stature: 1.05,
}

/**
 * Alexey Guzey as a cutout: oatmeal sweater with ribbed hem and cuffs, grey
 * scarf, round glasses, a coffee in his left hand and a book in his right. He sits at the
 * origin, facing +x, z up.
 */
export function Guzey() {
  const title = useMemo(() => cover(), [])
  return (
    <Cutout look={LOOK} seated speaker="guzey">
      {/* Sweater ribbing: a band at the hem and one at each cuff. */}
      <mesh position={[0, 0, 0.29]} rotation-x={UPRIGHT}>
        <cylinderGeometry args={[0.335, 0.34, 0.08, 12]} />
        <Paint color={RIB} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0, side * 0.365, 0.43]} rotation-x={UPRIGHT + side * 0.25}>
          <cylinderGeometry args={[0.09, 0.09, 0.07, 8]} />
          <Paint color={RIB} />
        </mesh>
      ))}

      {/* Scarf: wound once round the neck, one end hanging down the front. */}
      <mesh position={[0, 0, 0.82]}>
        <torusGeometry args={[0.22, 0.085, 8, 14]} />
        <Paint color={SCARF} />
      </mesh>
      <mesh position={[0.27, 0.09, 0.6]} rotation-y={0.12}>
        <boxGeometry args={[0.05, 0.15, 0.4]} />
        <Paint color={SCARF} />
      </mesh>

      {/* Coffee: a paper cup with a sleeve and lid, in the left hand. */}
      <group position={[0.1, 0.42, 0.47]} rotation-x={UPRIGHT}>
        <mesh>
          <cylinderGeometry args={[0.07, 0.055, 0.2, 10]} />
          <Paint color="#f4f1ea" />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.07, 0.063, 0.09, 10]} />
          <Paint color="#9a6a3c" />
        </mesh>
        <mesh position={[0, 0.11, 0]}>
          <cylinderGeometry args={[0.075, 0.075, 0.025, 10]} />
          <Paint color="#2b2b30" />
        </mesh>
      </group>

      {/* Book, held against his side in the right hand. */}
      <group position={[0.1, -0.44, 0.4]} rotation-y={-0.4}>
        <mesh>
          <boxGeometry args={[BOOK.thickness, BOOK.width, BOOK.height]} />
          <Paint color={NAVY} />
        </mesh>
        <mesh position={[0.005, 0, 0]}>
          <boxGeometry args={[0.065, 0.22, 0.3]} />
          <Paint color="#f2f2ee" />
        </mesh>
        {/* Front and back covers. A plane faces +z; a quarter turn about x stands it
            upright facing -y, and a quarter turn about z then points it at ±x. */}
        {[1, -1].map((side) => (
          <group key={side} rotation-z={(side * Math.PI) / 2}>
            <mesh position={[0, -BOOK.thickness / 2 - 0.003, 0]} rotation-x={UPRIGHT}>
              <planeGeometry args={[BOOK.width, BOOK.height]} />
              <Paint color="#ffffff" map={title} />
            </mesh>
          </group>
        ))}
      </group>
    </Cutout>
  )
}
