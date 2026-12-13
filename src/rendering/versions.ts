// The public names identify Git branches and Vite modes. Keep the existing URL
// values so bookmarks, the developer controls and pipeline links still work.
export type Optics = 'ink' | 'ink-v2' | 'v2'
const versions = { default: 'ink', photoreal: 'v2', 'ink-v2': 'ink-v2' } as const

function version(name: string): Optics | undefined {
  if (Object.hasOwn(versions, name)) return versions[name as keyof typeof versions]
}

/** An explicit Vite mode also works in CI, archives and detached checkouts. */
export function startupOptics(mode: string, branch: string): Optics {
  const prefix = 'version/'
  const name = branch.startsWith(prefix) ? branch.slice(prefix.length) : ''
  return version(mode) ?? version(name) ?? 'ink'
}

export function selectOptics(start: Optics, requested: string | null): Optics {
  if (requested === 'ink' || requested === 'v2') return requested
  return version(requested ?? '') ?? start
}
