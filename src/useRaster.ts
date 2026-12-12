import { useEffect, useRef } from 'react'

/**
 * A canvas of `width` × `height` CSS pixels, sharp on high-density screens,
 * repainted by `paint` every animation frame while mounted. Pass a module-level
 * function, so the loop is not restarted on every render.
 */
export function useRaster(
  width: number,
  height: number,
  paint: (g: CanvasRenderingContext2D) => void,
) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const g = canvas.current?.getContext('2d')
    if (!g) return
    const ratio = window.devicePixelRatio || 1
    g.canvas.width = width * ratio
    g.canvas.height = height * ratio
    g.scale(ratio, ratio)
    let frame = requestAnimationFrame(function draw() {
      paint(g)
      frame = requestAnimationFrame(draw)
    })
    return () => cancelAnimationFrame(frame)
  }, [width, height, paint])
  return canvas
}
