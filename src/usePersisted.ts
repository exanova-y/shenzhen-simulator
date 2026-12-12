import { useEffect, useState } from 'react'

/**
 * A switch remembered in localStorage as 'on' or 'off'. The fallback applies
 * only until the switch is first flipped, so a default can differ by optics
 * (keyed separately) without overriding what was chosen.
 */
export function usePersisted(key: string, fallback: boolean) {
  const [on, setOn] = useState(() => {
    const stored = localStorage.getItem(key)
    return stored === null ? fallback : stored === 'on'
  })
  useEffect(() => {
    localStorage.setItem(key, on ? 'on' : 'off')
  }, [key, on])
  return [on, setOn] as const
}
