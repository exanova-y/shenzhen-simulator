import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import type { RefObject } from 'react'

const DRAG_SPEED = 0.004 // rad per pixel

/** Mouse look: dragging on the canvas turns the head, which `yaw` and `pitch` hold in radians. */
export function useDragLook(yaw: RefObject<number>, pitch: RefObject<number>): void {
  const gl = useThree((state) => state.gl)
  useEffect(() => {
    const canvas = gl.domElement
    const drag = (event: PointerEvent) => {
      if (!canvas.hasPointerCapture(event.pointerId)) return
      // The head follows the pointer, as in a first-person game: drag right to look right, up to look up.
      yaw.current -= event.movementX * DRAG_SPEED
      pitch.current -= event.movementY * DRAG_SPEED
    }
    const grab = (event: PointerEvent) => {
      canvas.setPointerCapture(event.pointerId)
      canvas.style.cursor = 'grabbing'
    }
    const release = () => (canvas.style.cursor = 'grab')
    canvas.style.cursor = 'grab'
    canvas.addEventListener('pointerdown', grab)
    canvas.addEventListener('pointermove', drag)
    canvas.addEventListener('pointerup', release)
    canvas.addEventListener('pointercancel', release)
    return () => {
      canvas.style.cursor = ''
      canvas.removeEventListener('pointerdown', grab)
      canvas.removeEventListener('pointermove', drag)
      canvas.removeEventListener('pointerup', release)
      canvas.removeEventListener('pointercancel', release)
    }
  }, [gl, yaw, pitch])
}
