// What a polished surface reflects: a small painted sky, since the scene has no
// environment map of its own (the real sky is a shader, and nothing else shines).
import { CanvasTexture, EquirectangularReflectionMapping, SRGBColorSpace } from 'three'
import { CHROMA } from '../chroma/gamut.ts'
import { rgba } from './hardware.ts'

const STUDIO = CHROMA.reflection

let shared: CanvasTexture | undefined

/**
 * A panorama (equirectangular, top row = straight up), lit like a photo
 * studio rather than like the street: mostly dark, so a black surface stays
 * black, with a dim sky above, two tall bright panels on the horizon and a
 * hot spot for the sun. The panels and the sun are what show: streaks and a
 * glint that slide over the surface as it or the viewer moves. A true sky all
 * round turns polished black into silver. Made once and shared.
 */
export function sky(): CanvasTexture {
  if (shared) return shared
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const pen = canvas.getContext('2d')
  if (pen) {
    const fall = pen.createLinearGradient(0, 0, 0, 128)
    fall.addColorStop(0, STUDIO.zenith)
    fall.addColorStop(0.45, STUDIO.aboveHorizon)
    fall.addColorStop(0.55, STUDIO.belowHorizon)
    fall.addColorStop(1, STUDIO.nadir)
    pen.fillStyle = fall
    pen.fillRect(0, 0, 256, 128)
    // Tall light panels at two bearings, soft at the edges.
    for (const [x, width] of [
      [58, 16],
      [176, 9],
    ]) {
      const panel = pen.createLinearGradient(x - width, 0, x + width, 0)
      panel.addColorStop(0, rgba(STUDIO.panel, 0))
      panel.addColorStop(0.5, rgba(STUDIO.panel, 0.95))
      panel.addColorStop(1, rgba(STUDIO.panel, 0))
      pen.fillStyle = panel
      pen.fillRect(x - width, 26, width * 2, 62)
    }
    // The sun, high and to one side.
    const sun = pen.createRadialGradient(120, 22, 0, 120, 22, 14)
    sun.addColorStop(0, STUDIO.sun)
    sun.addColorStop(1, rgba(STUDIO.sun, 0))
    pen.fillStyle = sun
    pen.fillRect(100, 4, 40, 40)
  }
  shared = new CanvasTexture(canvas)
  shared.colorSpace = SRGBColorSpace
  shared.mapping = EquirectangularReflectionMapping
  return shared
}
