import { useEffect, useSyncExternalStore } from 'react'
import './retort.css'
import { physical } from './scene/keyboard.ts'
import { REMARK, retort } from './street/retort.ts'

const KEY = 'KeyF'

/**
 * Near someone on their phone, a speech bubble offering the remark: press F or
 * click it. How they take it shows over their head, and what it costs in the
 * irresponsibility score in the corner; nothing more is spelled out here.
 */
export function Retort() {
  const candidate = useSyncExternalStore(retort.subscribe, () => retort.candidate)

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.repeat || physical(event) !== KEY) return
      if (event.target instanceof HTMLInputElement) return
      retort.speak()
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [])

  return (
    <div className="retort">
      {candidate !== null && (
        <button className="remark" onClick={() => retort.speak()}>
          “{REMARK}” <kbd>F</kbd>
        </button>
      )}
    </div>
  )
}
