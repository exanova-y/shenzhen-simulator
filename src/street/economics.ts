/**
 * What each shop on the mall buys and sells, in yuan, from the walker's side
 * of the counter: + the shop pays the walker, − the walker pays the shop. Rows
 * are the generic trades on the sign boards (scene/signs.ts); a trade missing
 * an item does not deal in it. Prices spread across shops, so it pays to shop
 * a stolen card around. No three.js.
 */

/** A part an iPhone 13 comes apart into. */
export type Part = 'oled' | 'board' | 'camera' | 'chassis' | 'battery' | 'coil' | 'sensors'
export type Item = 'gpu' | 'phone' | 'screws' | 'book' | Part

/** One of each, from one phone. */
export const PARTS: Part[] = ['oled', 'board', 'camera', 'chassis', 'battery', 'coil', 'sensors']
export const ITEMS: Item[] = ['gpu', 'phone', 'screws', 'book', ...PARTS]

export const NAMES: Record<Item, string> = {
  gpu: 'Graphics card (Jensen’s)',
  phone: 'iPhone 13',
  screws: 'Screw set',
  book: 'Гибель империи (Alexey’s)',
  oled: 'OLED panel',
  board: 'Logic board',
  camera: 'Camera module',
  chassis: 'Aluminium chassis',
  battery: 'Li-ion battery',
  coil: 'Charging coil',
  sensors: 'Sensors, assorted',
}

// The phone repair row is the baseline (DESIGN.MD); other trades pay more for what they
// specialise in and less for what they only take in passing. A locked logic board sells low.
export const TARIFF = {
  'PHONE REPAIR': {
    screws: -35,
    ...{ oled: 277, board: 600, camera: 297, chassis: 100 },
    ...{ battery: 200, coil: 140, sensors: 34 },
  },
  COMPONENTS: { gpu: 9200, screws: -30, board: 520, coil: 120, sensors: 40 },
  'DIGITAL ACCESSORIES': { screws: -25, battery: 180, coil: 150 },
  DRONES: { gpu: 8600, camera: 320, battery: 210 },
  'COMPUTER MALL': { gpu: 10800 },
  'LED DISPLAYS': { oled: 300 },
  'SECURITY CAMERAS': { camera: 280 },
  'SMART WATCHES': { battery: 160, sensors: 45 },
  AUDIO: { coil: 130 },
  'CHIPS WHOLESALE': { gpu: 11800, board: 650 },
  'POWER BANKS': { battery: 230, coil: 145 },
  'DEV BOARDS': { gpu: 9800, screws: -40, board: 580, sensors: 38 },
} satisfies Record<string, Partial<Record<Item, number>>>

export type Trade = keyof typeof TARIFF

/** What the walker carries, item by item. */
export type Stock = Record<Item, number>

/** One thing to do over a counter: sell everything the shop buys, or buy one thing. */
export interface Deal {
  label: string
  /** yuan to the walker: + for a sale, − for a purchase */
  yuan: number
  /** items leaving (−) or joining (+) the walker's stock */
  change: Partial<Stock>
  /** false when the walker cannot pay */
  affordable: boolean
}

const yuan = (n: number) => `¥${Math.abs(n).toLocaleString('en-US')}`

/**
 * The deals open at a `trade`'s counter for someone holding `stock` and `cash`,
 * with `held` in hand. Only what is in hand is sold, every one of it in one
 * sale, and only if the trade buys it: the walker has to show what they are
 * selling. Tools are offered only to someone who needs them: a screw set to
 * whoever has a phone and no screws.
 */
export function deals(trade: Trade, stock: Stock, cash: number, held?: Item): Deal[] {
  const row: Partial<Record<Item, number>> = TARIFF[trade]
  const offers: Deal[] = []
  const price = held && row[held]
  if (held && price && price > 0 && stock[held] > 0) {
    const count = stock[held]
    const what = count === 1 ? NAMES[held] : `${count} × ${NAMES[held]}`
    offers.push({
      label: `Sell ${what} for ${yuan(price * count)}`,
      yuan: price * count,
      change: { [held]: -count },
      affordable: true,
    })
  }
  const screws = row.screws
  if (screws !== undefined && stock.phone > 0 && stock.screws === 0)
    offers.push({
      label: `Buy a screw set for ${yuan(screws)}`,
      yuan: screws,
      change: { screws: 1 },
      affordable: cash + screws >= 0,
    })
  return offers
}
