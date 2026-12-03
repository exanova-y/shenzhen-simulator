// Named stores from AMap (see scripts/amap.ts) and the bays they occupy.
// amap.json is already shuffled, so stores fill the mall in random order.
import data from './amap.json'
import type { Bay } from './frontage.ts'

export interface Tenant {
  /** shop name as on the sign, branch suffix removed */
  zh: string
  /** AMap category, e.g. 快餐厅, shown beside the name */
  en: string
  /** sign board colour */
  color: string
}

// Saturated boards readable with white lettering; cycled by store index.
const BOARDS = [
  '#c92a2a',
  '#1864ab',
  '#2b8a3e',
  '#e8590c',
  '#5f3dc4',
  '#0b7285',
  '#a61e4d',
  '#364fc7',
  '#087f5b',
  '#e67700',
]

// "华为授权体验店(华强北步行街店)" → "华为授权体验店": the branch is implied by where it stands.
const signName = (name: string) => name.replace(/[(（].*?[)）]/g, '').trim() || name

interface AmapStore {
  id: string
  name: string
  category: string
  address: string
  /** GCJ-02 "lon,lat" */
  location: string
}

// Cast: an empty stores array (before the first fetch) infers as never[].
const stores = data.stores as AmapStore[]

export const TENANTS: Tenant[] = stores.map((store, i) => ({
  zh: signName(store.name),
  en: store.category,
  color: BOARDS[i % BOARDS.length],
}))

export const TENANCY_ATTRIBUTION = data.attribution

export const MALL = '华强路步行街'

/** Picks `count` items spread evenly through `items`, so stores are not bunched. */
export function spread<T>(items: T[], count: number): T[] {
  const n = Math.min(count, items.length)
  return Array.from({ length: n }, (_, k) => items[Math.floor(((k + 0.5) * items.length) / n)])
}

/** Bay index → tenant index for every bay a named store occupies. */
export function lease(bays: Bay[]): Map<number, number> {
  // North to south, so the spread follows a walk down the mall.
  const mallward = bays
    .map((_, i) => i)
    .filter((i) => bays[i].surface.name === MALL)
    .sort((a, b) => bays[b].center[1] - bays[a].center[1])
  const leases = new Map<number, number>()
  spread(mallward, TENANTS.length).forEach((bay, t) => leases.set(bay, t))
  return leases
}
