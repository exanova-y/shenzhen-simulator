import { useEffect, useState } from 'react'
import './keycaps.css'
import { physical } from './scene/keyboard.ts'

/** Each cap: the keys that light it, an optional small modifier line, and its label. */
const CAPS: { codes: string[]; hint?: string; label: string }[] = [
  { codes: ['ShiftLeft', 'ShiftRight'], hint: 'shift W', label: 'fly' },
  { codes: ['KeyW'], label: 'W' },
  { codes: ['Space'], hint: 'space', label: 'rise' },
  { codes: ['KeyA'], label: 'A' },
  { codes: ['KeyS'], label: 'S' },
  { codes: ['KeyD'], label: 'D' },
]

/** The walk keys, bottom left, each cap lit while its key is held. */
export function Keycaps() {
  const [held, setHeld] = useState<ReadonlySet<string>>(new Set())

  useEffect(() => {
    const change = (down: boolean) => (event: KeyboardEvent) => {
      const code = physical(event)
      setHeld((prev) => {
        if (prev.has(code) === down) return prev
        const next = new Set(prev)
        if (down) next.add(code)
        else next.delete(code)
        return next
      })
    }
    const press = change(true)
    const release = change(false)
    // A key released while the window is unfocused never sends keyup.
    const clear = () => setHeld(new Set())
    window.addEventListener('keydown', press)
    window.addEventListener('keyup', release)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', press)
      window.removeEventListener('keyup', release)
      window.removeEventListener('blur', clear)
    }
  }, [])

  return (
    <div className="keycaps" aria-hidden="true">
      {CAPS.map(({ codes, hint, label }) => (
        <kbd key={label} className={codes.some((c) => held.has(c)) ? 'held' : undefined}>
          {hint && <small>{hint}</small>}
          <span>{label}</span>
        </kbd>
      ))}
    </div>
  )
}
