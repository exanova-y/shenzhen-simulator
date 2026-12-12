import { useSyncExternalStore } from 'react'
import type { Material } from 'three'

/**
 * What the shader-graph panel is looking at. Held outside React because the
 * two ends are in different trees: the picker runs inside the canvas
 * (Probe.tsx), the panel in the page (ShaderGraph.tsx).
 */
export interface Specimen {
  /** what was clicked, for the panel's heading */
  label: string
  material: Material
}

interface State {
  open: boolean
  specimen: Specimen | null
}

const KEY = 'shaderGraph'
let state: State = { open: localStorage.getItem(KEY) === 'open', specimen: null }
const listeners = new Set<() => void>()

function set(next: Partial<State>) {
  state = { ...state, ...next }
  localStorage.setItem(KEY, state.open ? 'open' : 'closed')
  for (const listener of listeners) listener()
}

export const probe = {
  toggle: () => set({ open: !state.open }),
  pick: (specimen: Specimen) => set({ specimen }),
}

export function useProbe(): State {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => state,
  )
}
