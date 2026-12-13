import { useSyncExternalStore } from 'react'
import { BLAST_RADII, COSMOS } from './cosmos.ts'

// The HUD and the 3D scene render in separate React roots.
let current = { colors: COSMOS.blast.rainbow, radii: BLAST_RADII }
const listeners = new Set<() => void>()
const snapshot = () => current

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

if (import.meta.hot) {
  import.meta.hot.accept('./cosmos.ts', (next) => {
    if (!next) return
    current = { colors: next.COSMOS.blast.rainbow, radii: next.BLAST_RADII }
    for (const listener of listeners) listener()
  })
}

export function useBlastPalette() {
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}
