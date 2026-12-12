// The plants of the street and how big each grows here.

export type Species =
  | 'banyan'
  | 'camphor'
  | 'orchid'
  | 'orange'
  | 'palm'
  | 'bougainvillea'
  | 'pyrrosia'
  | 'rhaphiolepis'
  | 'ixora'
  | 'ixoraYellow'
  | 'ixoraPurple'
  | 'mangrove'

/** Shrubs: drawn as scanned, solid as a plain round mass (physics/relief.ts). */
export const SHRUBS: Species[] = [
  'bougainvillea',
  'pyrrosia',
  'rhaphiolepis',
  'ixora',
  'ixoraYellow',
  'ixoraPurple',
]

export interface Habit {
  zh: string
  en: string
  /** metres, as planted along a Shenzhen street rather than at full forest size */
  height: [min: number, max: number]
}

export const HABIT: Record<Species, Habit> = {
  banyan: { zh: '细叶榕', en: 'Chinese banyan', height: [12, 15] },
  camphor: { zh: '香樟', en: 'Camphor tree', height: [9, 12] },
  orchid: { zh: '洋紫荆', en: 'Orchid tree', height: [6, 8] },
  orange: { zh: '年桔', en: 'Chinese orange tree', height: [2.2, 2.9] },
  palm: { zh: '银海枣', en: 'Silver date palm (Phoenix sylvestris)', height: [13, 17] },
  bougainvillea: { zh: '簕杜鹃', en: 'Bougainvillea', height: [1.1, 1.6] },
  // Clipped into low mounds along the hedge beds; it grows wild as an epiphytic fern.
  pyrrosia: { zh: '石韦', en: 'Tongue fern (Pyrrosia lingua)', height: [1.0, 1.3] },
  // Indian hawthorn, a common clipped shrub of South China streets; here in pink flower.
  rhaphiolepis: { zh: '车轮梅', en: 'Indian hawthorn (Rhaphiolepis)', height: [0.8, 1.1] },
  // Jungle geranium, flowering scarlet most of the year in Shenzhen's planters.
  ixora: { zh: '龙船花', en: 'Ixora (jungle geranium)', height: [1.0, 1.4] },
  // Its yellow and violet cultivars, set out with the red along the planters' dirt strips.
  ixoraYellow: { zh: '黄龙船花', en: 'Yellow ixora', height: [1.0, 1.4] },
  ixoraPurple: { zh: '紫龙船花', en: 'Purple ixora', height: [1.0, 1.4] },
  // The flooded street's only tree (street/inundation.ts): stilt-rooted, as along Shenzhen Bay.
  mangrove: { zh: '红树', en: 'Mangrove', height: [5, 7.5] },
}

export interface Plant {
  species: Species
  /** local metres; z is the height of the soil it stands in */
  position: [x: number, y: number, z: number]
  /** metres */
  height: number
  /** radians about the vertical, so repeated models do not look stamped */
  turn: number
}
