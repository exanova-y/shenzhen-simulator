import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { game } from '../gameController.ts'
import { useDragLook } from './keyboardInput.ts'
import { physical } from './keyboard.ts'
import type { Terrain, Walker } from './walker.ts'
import { useResume } from './walkSpawn.ts'

/**
 * The input half of walking: puts the keys held, key presses and the mouse
 * look into the walker (walker.ts), and sets the camera up where the last visit
 * left off. The walker's own system moves it each frame. Draws nothing.
 */
export function WalkControls({ walker, terrain }: { walker: Walker; terrain: Terrain }) {
  const get = useThree((state) => state.get)

  useResume(terrain.extent, walker.yaw, walker.pitch)

  useEffect(() => {
    const keys = walker.held
    // Arrow keys and Space would otherwise scroll the page, and Space would press a focused HUD button.
    const swallow = (event: KeyboardEvent, code: string) => {
      if (code.startsWith('Arrow') || code === 'Space') event.preventDefault()
    }
    const down = (event: KeyboardEvent) => {
      const code = physical(event)
      swallow(event, code)
      keys.add(code)
      // Once the game is over a key does nothing: no jump is banked for the restart.
      if (event.repeat || game.phase === 'gameover') return
      const { x, z } = get().camera.position
      walker.press(code, event.timeStamp, [x, -z], terrain)
    }
    const up = (event: KeyboardEvent) => {
      const code = physical(event)
      swallow(event, code)
      keys.delete(code)
      if (code === 'KeyW') walker.sprint = false
    }
    // A key released while the window is unfocused never sends keyup.
    const clear = () => {
      keys.clear()
      walker.sprint = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
    }
  }, [walker, terrain, get])

  useDragLook(walker.yaw, walker.pitch)

  return null
}
