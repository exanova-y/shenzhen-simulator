// Canvas art for the flautist's pitch: his lettered carton, his payment code, his enamel mug.
import { useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { Paint } from '../rendering/Paint.tsx'
import { CHROMA } from '../chroma/gamut.ts'

const UPRIGHT = Math.PI / 2
const ENAMEL = CHROMA.flautistAlms.enamel
const RIM = CHROMA.flautistAlms.rim
const MUG = { radius: 0.09, height: 0.13 }
const COINS: [number, number][] = [
  [0.02, 0.01],
  [-0.03, 0.02],
  [0.01, -0.03],
]

const INK = CHROMA.flautistAlms.ink
const BRUSH = '"Kaiti SC", "STKaiti", "KaiTi", serif'

function paper(width: number, height: number, paint: (pen: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d')
  if (pen) paint(pen)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** A torn carton flap brushed in marker: 笛子独奏《梁祝》, and a thank-you. */
function placard(): CanvasTexture {
  return paper(440, 304, (pen) => {
    pen.fillStyle = CHROMA.flautistAlms.carton
    pen.fillRect(0, 0, 440, 304)
    pen.fillStyle = INK
    pen.textAlign = 'center'
    pen.font = `bold 46px ${BRUSH}`
    pen.fillText('笛子独奏', 220, 80)
    pen.font = `bold 92px ${BRUSH}`
    pen.fillText('《梁祝》', 214, 190)
    pen.font = `34px ${BRUSH}`
    pen.fillText('谢谢好心人', 228, 262)
  })
}

// A deterministic scatter, so the code is the same on every load; it encodes nothing.
function modules(size: number): boolean[] {
  let seed = 20260
  return Array.from({ length: size * size }, () => {
    seed = (seed * 16807) % 2147483647
    return seed % 2 === 0
  })
}

/** A QR-like code on a green card under 扫码赞赏 ("scan to tip"): it decodes to nothing. */
function card(): CanvasTexture {
  return paper(240, 320, (pen) => {
    pen.fillStyle = CHROMA.flautistAlms.payCard
    pen.fillRect(0, 0, 240, 320)
    pen.fillStyle = CHROMA.flautistAlms.payPaper
    pen.fillRect(20, 70, 200, 200)
    pen.textAlign = 'center'
    pen.font = 'bold 34px "PingFang SC", sans-serif'
    pen.fillText('扫码赞赏', 120, 50)
    const size = 21
    const cell = 180 / size
    const grid = modules(size)
    pen.fillStyle = INK
    grid.forEach((dark, i) => {
      if (dark) pen.fillRect(30 + (i % size) * cell, 80 + Math.floor(i / size) * cell, cell, cell)
    })
    // The three finder squares in the corners, painted over the scatter on a white margin,
    // are what make it read as a QR code at a glance.
    for (const [col, row] of [
      [0, 0],
      [size - 7, 0],
      [0, size - 7],
    ]) {
      const [x, y] = [30 + col * cell, 80 + row * cell]
      pen.fillStyle = CHROMA.flautistAlms.payPaper
      pen.fillRect(x - cell, y - cell, cell * 9, cell * 9)
      pen.fillStyle = INK
      pen.fillRect(x, y, cell * 7, cell * 7)
      pen.fillStyle = CHROMA.flautistAlms.payPaper
      pen.fillRect(x + cell, y + cell, cell * 5, cell * 5)
      pen.fillStyle = INK
      pen.fillRect(x + cell * 2, y + cell * 2, cell * 3, cell * 3)
    }
    pen.fillStyle = CHROMA.flautistAlms.payPaper
    pen.font = '22px "PingFang SC", sans-serif'
    pen.fillText('微信 · 支付宝', 120, 302)
  })
}

/** White enamel round the mug: a red star and 为人民服务, "serve the people", as on the old ones. */
function mug(): CanvasTexture {
  return paper(512, 128, (pen) => {
    pen.fillStyle = ENAMEL
    pen.fillRect(0, 0, 512, 128)
    pen.fillStyle = CHROMA.flautistAlms.mugLettering
    pen.textAlign = 'center'
    pen.font = 'bold 40px "Kaiti SC", "STKaiti", serif'
    pen.fillText('为人民服务', 128, 82)
    pen.font = '56px serif'
    pen.fillText('★', 330, 86)
  })
}

/**
 * What passers-by pay into and read, laid out round the flautist: the mug, the payment
 * code and the lettered flap. In the pitch's frame (Flautist.tsx), z up.
 */
export function Alms() {
  const sign = useMemo(() => placard(), [])
  const code = useMemo(() => card(), [])
  const enamel = useMemo(() => mug(), [])
  return (
    <>
      {/* The enamel mug, red-lettered, with a few coins in it. */}
      <group position={[1.0, 0.32, 0]}>
        <mesh position-z={MUG.height / 2} rotation-x={UPRIGHT} castShadow>
          <cylinderGeometry args={[MUG.radius, MUG.radius * 0.94, MUG.height, 14, 1, true]} />
          <Paint color={ENAMEL} map={enamel} doubleSided />
        </mesh>
        <mesh position-z={MUG.height}>
          <torusGeometry args={[MUG.radius, 0.008, 4, 14]} />
          <Paint color={RIM} />
        </mesh>
        <mesh position-z={0.004}>
          <circleGeometry args={[MUG.radius * 0.94, 14]} />
          <Paint color={ENAMEL} />
        </mesh>
        {COINS.map(([x, y], i) => (
          <mesh key={i} position={[x, y, 0.012 + i * 0.006]} rotation-x={UPRIGHT}>
            <cylinderGeometry args={[0.022, 0.022, 0.005, 10]} />
            <Paint
              color={i === 1 ? CHROMA.flautistAlms.goldCoin : CHROMA.flautistAlms.silverCoin}
            />
          </mesh>
        ))}
      </group>

      {/* The payment code on a little easel, turned to people passing. */}
      <group position={[1.05, -0.3, 0]} rotation-z={-0.35}>
        <mesh position={[0, 0, 0.17]} rotation={[UPRIGHT, UPRIGHT, 0]} castShadow>
          <planeGeometry args={[0.24, 0.32]} />
          <Paint color={CHROMA.flautistAlms.textureTint} map={code} doubleSided />
        </mesh>
        <mesh position={[-0.06, 0, 0.15]} rotation-y={0.35}>
          <boxGeometry args={[0.01, 0.03, 0.3]} />
          <Paint color={CHROMA.flautistAlms.easelLeg} />
        </mesh>
      </group>

      {/* The lettered flap of carton, propped against his left knee. */}
      <mesh position={[0.75, 0.5, 0.2]} rotation={[UPRIGHT, UPRIGHT + 0.25, 0]} castShadow>
        <planeGeometry args={[0.55, 0.38]} />
        <Paint color={CHROMA.flautistAlms.textureTint} map={sign} doubleSided />
      </mesh>
    </>
  )
}
