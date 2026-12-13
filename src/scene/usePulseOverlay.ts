import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, type RefObject } from 'react'
import { Vector3, type Group } from 'three'
import { RAILGUN } from '../physics/railgunImpulse.ts'
import { image, torus } from '../physics/index.ts'
import { audience } from '../street/guzeyAudience.ts'
import { drawnAt } from './cull.ts'
import { pulseSprite, TIP } from './pulseSprite.ts'
import { captureRail, type Rail } from './starPath.ts'

const chest = new Vector3()
const point = new Vector3()
const shift = new Vector3()

// Rotate the completed low-resolution picture as a unit. Rotating individual
// pixel rectangles would leave antialiased seams between them.
export function usePulseOverlay(body: RefObject<Group | null>) {
  const rail = useRef<Rail | null>(null)
  const layers = useRef<{
    screen: CanvasRenderingContext2D
    strip: CanvasRenderingContext2D
  } | null>(null)
  useEffect(() => () => layers.current?.screen.canvas.remove(), [])
  useFrame(({ clock, camera, gl, size }) => {
    const t = audience.beamTime(clock.elapsedTime)
    if (!body.current || t === null || t < -RAILGUN.charge || t >= 0.65) {
      if (layers.current) layers.current.screen.canvas.hidden = true
      return
    }
    if (!layers.current) {
      const canvas = document.createElement('canvas')
      canvas.setAttribute('aria-hidden', 'true')
      canvas.style.cssText =
        'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;image-rendering:pixelated'
      gl.domElement.parentElement!.append(canvas)
      layers.current = {
        screen: canvas.getContext('2d')!,
        strip: document.createElement('canvas').getContext('2d')!,
      }
    }
    const { screen, strip } = layers.current
    const canvas = screen.canvas
    body.current.localToWorld(chest.set(0, 0, 0.8))
    const cell = torus.cell
    // Match the copy used by Guzey's interaction prompt, including across a seam.
    const dxWorld = chest.x - camera.position.x
    const dzWorld = chest.z - camera.position.z
    const [east, north] = image(cell, [dxWorld, -dzWorld])
    shift.set(east - dxWorld, 0, -north - dzWorld)
    chest.add(shift)
    if (cell) drawnAt(point, chest, camera.position, [Math.cos(cell.angle), -Math.sin(cell.angle)])
    else point.copy(chest)
    camera.updateMatrixWorld()
    point.project(camera)
    // A repeat can follow him above the frame. Let the canvas clip the far end.
    canvas.hidden =
      Math.abs(point.z) > 1 || (t < 0 && (Math.abs(point.x) > 1 || Math.abs(point.y) > 1))
    if (canvas.hidden) return

    const scale = Math.max(1, Math.min(size.width / 310, size.height / 184))
    const w = Math.round(size.width / scale)
    const h = Math.round(size.height / scale)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      strip.canvas.width = Math.ceil(Math.hypot(w, h)) + 160
      strip.canvas.height = 180
    }
    // Enter from the edge farther from Alexey so even a narrow view has room for the beam.
    const side = point.x < -0.24 ? -1 : 1
    const drop = Math.max(0, 1 - (t + RAILGUN.charge) * 4, (t - 0.4) * 4)
    const kick = t < 0 ? 0 : Math.max(0, 1 - t / 0.22)
    const x = 4 - Math.round(11 * kick)
    const y = h * 0.78 + drop * (h * 0.22 + 65)
    const dx = ((1 + side * point.x) * w) / 2 - x
    const dy = ((1 - point.y) * h) / 2 - y
    const id = audience.speech?.id
    if (t >= 0 && id !== undefined && rail.current?.id !== id) {
      // Back-project the actual tip of the pixel sprite, then freeze both ends at impact.
      const ratio = TIP / Math.max(TIP, Math.hypot(dx, dy))
      const tip = new Vector3(
        side * ((2 * (x + dx * ratio)) / w - 1),
        1 - (2 * (y + dy * ratio)) / h,
        0.5,
      )
      rail.current = captureRail(id, camera, tip, chest, shift)
    }
    strip.setTransform(1, 0, 0, 1, 32, 90)
    strip.clearRect(-32, -90, strip.canvas.width, 180)
    pulseSprite(strip, t, Math.min(strip.canvas.width - 64, Math.round(Math.hypot(dx, dy))))
    screen.clearRect(0, 0, w, h)
    screen.save()
    screen.imageSmoothingEnabled = false
    screen.translate(side > 0 ? x : w - x, y)
    screen.scale(side, 1)
    screen.rotate(Math.atan2(dy, dx))
    screen.drawImage(strip.canvas, -32, -90)
    screen.restore()
  }, 0.5)
  return rail
}
