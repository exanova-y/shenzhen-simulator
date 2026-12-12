/**
 * Which optics the page renders with: the original ink-and-toon look on WebGL,
 * ink-v2 (the same look on a flooded street: water between the buildings,
 * bamboo walkways over it), or v2 on WebGPU. Fixed at load, because a renderer cannot be swapped
 * under a live scene: every material would have to recompile for the other
 * backend, and the ink pass's hand-written GLSL does not run on WebGPU at all.
 */
export type Optics = 'ink' | 'ink-v2' | 'v2'

const KEY = 'optics'

function read(): Optics {
  // Tests import scene modules under Node, where there is no page to read.
  if (typeof location === 'undefined') return 'ink'
  // Remembered per tab (sessionStorage), not per origin: /walk and /walkv2 share one origin, and a
  // v2 choice kept in localStorage made every later visit open in v2. Ink is the default; v2 is
  // chosen in developer mode or with ?optics=v2.
  localStorage.removeItem(KEY)
  const asked = new URLSearchParams(location.search).get(KEY) ?? sessionStorage.getItem(KEY)
  // 'photoreal' is what v2 was called: old links and remembered choices still land on it.
  if (asked === 'ink-v2') return 'ink-v2'
  return asked === 'v2' || asked === 'photoreal' ? 'v2' : 'ink'
}

export const OPTICS: Optics = read()
export const V2 = OPTICS === 'v2'
/** The flooded street: an ink-look world, so WebGL, and everything else ink does. */
export const FLOODED = OPTICS === 'ink-v2'

/** Remembers the choice for this tab and reloads into it. */
export function switchOptics(next: Optics) {
  sessionStorage.setItem(KEY, next)
  const url = new URL(location.href)
  url.searchParams.delete(KEY)
  location.replace(url)
}
