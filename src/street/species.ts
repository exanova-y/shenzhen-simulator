// The plants of the street and how big each grows here.

export type Species = 'banyan' | 'camphor' | 'orchid' | 'orange' | 'palm' | 'bougainvillea'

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
  palm: { zh: '大王椰', en: 'Royal palm', height: [13, 17] },
  bougainvillea: { zh: '簕杜鹃', en: 'Bougainvillea', height: [1.1, 1.6] },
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
