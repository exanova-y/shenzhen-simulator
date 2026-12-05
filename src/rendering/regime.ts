/**
 * Which optics the page renders with: the original ink-and-toon look on WebGL,
 * or photoreal on WebGPU. Fixed at load, because a renderer cannot be swapped
 * under a live scene: every material would have to recompile for the other
 * backend, and the ink pass's hand-written GLSL does not run on WebGPU at all.
 */
export type Optics = 'ink' | 'photoreal'

const KEY = 'optics'

function read(): Optics {
  // Tests import scene modules under Node, where there is no page to read.
  if (typeof location === 'undefined') return 'ink'
  const asked = new URLSearchParams(location.search).get(KEY) ?? localStorage.getItem(KEY)
  return asked === 'photoreal' ? 'photoreal' : 'ink'
}

export const OPTICS: Optics = read()
export const PHOTOREAL = OPTICS === 'photoreal'

/** Remembers the choice and reloads into it. */
export function switchOptics(next: Optics) {
  localStorage.setItem(KEY, next)
  const url = new URL(location.href)
  url.searchParams.delete(KEY)
  location.replace(url)
}
