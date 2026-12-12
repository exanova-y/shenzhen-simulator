import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import type { Group } from 'three'
import { custody, manifested } from '../street/jensenAwareness.ts'
import { Paint } from '../rendering/Paint.tsx'
import { CHROMA } from '../chroma/gamut.ts'

const UPRIGHT = Math.PI / 2
const LID = 0.17 // metres; drawn larger than life so the print reads from the bank

/**
 * The lid of an AMD FX-9590: 220 W for eight cores that lost to four, the chip
 * the internet calls a space heater. The worst trade a GPU could be swapped for.
 */
function print(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const pen = canvas.getContext('2d')
  if (pen) {
    pen.fillStyle = CHROMA.jensenDecoyCPU.lid
    pen.fillRect(0, 0, 256, 256)
    pen.fillStyle = CHROMA.jensenDecoyCPU.lidLettering
    pen.textAlign = 'center'
    pen.font = 'bold 64px Helvetica, Arial, sans-serif'
    pen.fillText('AMD FX', 128, 96, 236)
    pen.font = 'bold 40px Helvetica, Arial, sans-serif'
    pen.fillText('FX-9590', 128, 152, 236)
    pen.fillStyle = CHROMA.jensenDecoyCPU.wattage
    pen.font = 'bold 34px Helvetica, Arial, sans-serif'
    pen.fillText('220W 🔥', 128, 212, 236)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/**
 * The CPU slipped into Jensen's hand in place of his card: a green substrate
 * under a printed nickel lid, held up the way the card was. It shows from the
 * swap until the next card starts to grow, which takes its place.
 */
export function Decoy({ position }: { position: [number, number, number] }) {
  const chip = useRef<Group>(null)
  const lid = useMemo(() => print(), [])
  useFrame(({ clock }) => {
    if (!chip.current) return
    const { robbedAt } = custody.situation
    chip.current.visible = robbedAt !== null && manifested(robbedAt, clock.elapsedTime) === 0
  })
  return (
    <group ref={chip} position={position} visible={false}>
      <mesh>
        <boxGeometry args={[0.02, LID + 0.06, LID + 0.06]} />
        <Paint color={CHROMA.jensenDecoyCPU.substrate} />
      </mesh>
      {/* A plane faces +z; a quarter turn about x stands it facing −y, one about z turns it to +x. */}
      <group rotation-z={UPRIGHT}>
        <mesh position={[0, -0.012, 0]} rotation-x={UPRIGHT}>
          <planeGeometry args={[LID, LID]} />
          <Paint color={CHROMA.jensenDecoyCPU.lidTint} map={lid} />
        </mesh>
      </group>
    </group>
  )
}
