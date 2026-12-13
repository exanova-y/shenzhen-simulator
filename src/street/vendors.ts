// The vendor sampan's plan, its seven hawkers and where their wares stand. Pure data: the scene
// (src/rendering/ink-v2/VendorSampan.tsx) builds it. Invented people, none drawn from life.
import type { FLOTILLA } from '../chroma/flotilla.ts'

type Paints = (typeof FLOTILLA)['vendors']
export type Skin = keyof Paints['skins']
export type Tress = keyof Paints['tresses']
export type Cloth = keyof Paints['cloths']
export type Ware = 'quadcopter' | 'oscilloscope' | 'stepper' | 'spool' | 'board'
export type Cut = 'crop' | 'bun' | 'bob' | 'cap' | 'shaved'
/** offer: right arm held out level, the ware in hand; idle: both arms at the sides. */
export type Pose = 'offer' | 'idle'

/** Boat metres: bow towards +x, z up from the waterline, origin amidships. */
export const HULL_PLAN = {
  /** centre to bow tip (and, near enough, to the transom) */
  half: 5.5,
  /** centre to either side at the widest */
  beam: 1.3,
  /** deck height above the water */
  deck: 0.55,
  /** keel depth below the water: the hull sits in it, not on it */
  keel: -0.3,
  /** the canopy's fore and aft ends; open deck forward of it */
  canopy: [-5.2, -1.4] as [number, number],
}

export interface Vendor {
  epithet: string
  /** deck position, boat metres */
  spot: [number, number]
  /** radians in the boat frame; ±π/2 faces a bank */
  facing: number
  stature: number
  skin: Skin
  cut: Cut
  tress: Tress
  top: Cloth
  bottom: Cloth
  apron?: Cloth
  pose: Pose
  holds?: Ware
}

const PORT = Math.PI / 2
const STARBOARD = -Math.PI / 2

export const VENDORS: Vendor[] = [
  {
    epithet: 'rotorMatriarch',
    spot: [4.4, 0],
    facing: 0,
    stature: 0.95,
    skin: 'honey',
    cut: 'bun',
    tress: 'silver',
    top: 'vermilion',
    bottom: 'charcoal',
    apron: 'coconut',
    pose: 'offer',
    holds: 'quadcopter',
  },
  {
    epithet: 'traceOracle',
    spot: [2.7, 0.78],
    facing: PORT,
    stature: 1.02,
    skin: 'umber',
    cut: 'shaved',
    tress: 'jet',
    top: 'teal',
    bottom: 'denim',
    pose: 'idle',
  },
  {
    epithet: 'laminateHerald',
    spot: [2.5, -0.8],
    facing: STARBOARD,
    stature: 0.9,
    skin: 'porcelain',
    cut: 'bob',
    tress: 'henna',
    top: 'marigold',
    bottom: 'dusk',
    pose: 'offer',
    holds: 'board',
  },
  {
    epithet: 'coilSage',
    spot: [1.0, 0.82],
    facing: PORT,
    stature: 0.97,
    skin: 'ebony',
    cut: 'crop',
    tress: 'ash',
    top: 'jade',
    bottom: 'charcoal',
    apron: 'ochre',
    pose: 'offer',
    holds: 'spool',
  },
  {
    epithet: 'propellerApprentice',
    spot: [0.8, -0.78],
    facing: STARBOARD,
    stature: 0.86,
    skin: 'almond',
    cut: 'cap',
    tress: 'jet',
    top: 'coconut',
    bottom: 'denim',
    apron: 'rust',
    pose: 'offer',
    holds: 'quadcopter',
  },
  {
    epithet: 'reticleBroker',
    spot: [-0.7, -0.72],
    facing: STARBOARD,
    stature: 1.0,
    skin: 'almond',
    cut: 'crop',
    tress: 'chestnut',
    top: 'dusk',
    bottom: 'charcoal',
    pose: 'idle',
  },
  {
    epithet: 'phosphorAuntie',
    spot: [-0.9, 0.75],
    facing: PORT,
    stature: 0.92,
    skin: 'honey',
    cut: 'bob',
    tress: 'jet',
    top: 'violet',
    bottom: 'ochre',
    apron: 'coconut',
    pose: 'offer',
    holds: 'oscilloscope',
  },
]

export interface Display {
  ware: Ware
  /** deck position, boat metres */
  at: [number, number]
  /** radians: which way its front faces */
  turn: number
  /** stands on a crate rather than the deck */
  crated?: boolean
  /** metres above the deck it flies at; only a quadcopter flies */
  hover?: number
  /** radians it leans back from upright, e.g. a board propped against a crate */
  lean?: number
}

export const DISPLAYS: Display[] = [
  { ware: 'oscilloscope', at: [3.3, 0.2], turn: PORT, crated: true },
  { ware: 'oscilloscope', at: [1.8, -0.25], turn: STARBOARD, crated: true },
  { ware: 'quadcopter', at: [1.8, 0.3], turn: 0.4, crated: true },
  { ware: 'oscilloscope', at: [0.1, 0.25], turn: PORT, crated: true },
  { ware: 'board', at: [0.1, -0.15], turn: STARBOARD, lean: 0.3 },
  { ware: 'stepper', at: [-2.1, 0.1], turn: PORT },
  { ware: 'stepper', at: [-3.7, -0.2], turn: STARBOARD },
  { ware: 'spool', at: [-4.7, 0.55], turn: 0 },
  { ware: 'spool', at: [-4.6, -0.5], turn: 0.6 },
  { ware: 'spool', at: [-2.9, 0.75], turn: 1.1 },
  { ware: 'board', at: [-2.9, -0.8], turn: STARBOARD, lean: 0.25 },
  { ware: 'board', at: [-4.8, 0], turn: 0, lean: 0.2 },
  { ware: 'quadcopter', at: [3.6, 0.9], turn: 0, hover: 1.6 },
  { ware: 'quadcopter', at: [1.4, -1.7], turn: 1, hover: 1.9 },
  { ware: 'quadcopter', at: [0.3, 0], turn: 2, hover: 2.3 },
  { ware: 'quadcopter', at: [5.0, -0.4], turn: 3, hover: 1.2 },
  // A swarm on show: out over the water either side, and high over the canopy.
  { ware: 'quadcopter', at: [2.6, 2.4], turn: 0.7, hover: 1.4 },
  { ware: 'quadcopter', at: [-1.2, 2.6], turn: 4, hover: 2.1 },
  { ware: 'quadcopter', at: [-3.8, -2.3], turn: 5, hover: 1.7 },
  { ware: 'quadcopter', at: [4.2, -2.1], turn: 1.6, hover: 2.6 },
  { ware: 'quadcopter', at: [-2.0, 0.3], turn: 2.6, hover: 3.4 },
  { ware: 'quadcopter', at: [-4.4, 0.8], turn: 3.7, hover: 3.0 },
  { ware: 'quadcopter', at: [6.3, 0.6], turn: 4.8, hover: 1.9 },
  { ware: 'quadcopter', at: [0.9, 2.9], turn: 5.5, hover: 2.8 },
  { ware: 'quadcopter', at: [2.6, -0.35], turn: 0.9, crated: true },
  { ware: 'quadcopter', at: [4.3, 0.4], turn: 2.2, crated: true },
]
