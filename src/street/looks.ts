// What the cartoon pedestrians look like: complexion, hair, glasses, clothes.

export type Origin = 'chinese' | 'russian' | 'indian' | 'african' | 'arab'

/** Hair models in public/models/hair. */
export const HAIRS = ['parted', 'tousled', 'ponytail', 'long', 'bob'] as const
/** Those, and styles built in the scene from primitives. */
export type Hair = (typeof HAIRS)[number] | 'afro' | 'dreadlocks' | 'crop'
export type Glasses = 'round' | 'square'
/** Something worn on the head. All but the kippah cover the hair, which is then not drawn. */
export interface Headwear {
  kind: 'hijab' | 'turban' | 'keffiyeh' | 'kippah' | 'cap'
  color: string
}
/** What a face shows through its brows, lids and mouth. */
export const MOODS = ['nonchalant', 'smug', 'happy'] as const
export type Mood = (typeof MOODS)[number]

/** What tells one figure from the next. */
export interface Look {
  origin: Origin
  skin: string
  hair: Hair
  hairColor: string
  /** extra length hanging behind, below the jaw, in figure metres (stature 1); none when omitted */
  hairFall?: number
  glasses?: Glasses
  headwear?: Headwear
  /** turns its head to glance at the viewer now and then */
  glances?: boolean
  /** keeps its head turned to the viewer whenever they are in sight; overrides glances */
  tracks?: boolean
  /** pupils follow the viewer */
  watchful?: boolean
  /** absorbed in a phone: reading it held out in front, or on a call with it at the ear */
  phone?: 'reading' | 'call'
  /** brows, lids and mouth set to an expression; a plain face when omitted */
  mood?: Mood
  top: string
  bottom: string
  /** relative height, 1 = 1.6 m */
  stature: number
}

/** Thirty people: Shenzhen first, then its visitors. */
export const MIX: Origin[] = [
  ...Array(11).fill('chinese'),
  ...Array(6).fill('russian'),
  ...Array(6).fill('indian'),
  ...Array(4).fill('african'),
  ...Array(3).fill('arab'),
]

const STRAIGHT: Hair[] = [...HAIRS]

interface Palette {
  skin: string[]
  hairColor: string[]
  hair: Hair[]
  top: string[]
}

// Differences are kept to complexion, hair and everyday clothes; no costume, no caricature.
const PALETTE: Record<Origin, Palette> = {
  chinese: {
    skin: ['#f0c8a0', '#e8b98f', '#f3d2ad'],
    hairColor: ['#1c1a1a', '#262120', '#3a2c26'],
    hair: STRAIGHT,
    top: ['#f2f2ee', '#2f4b7c', '#d94f4f', '#f0c040', '#5a8f6a', '#30323a'],
  },
  russian: {
    skin: ['#f6d7c0', '#f2cdb4', '#f8dfcc'],
    hairColor: ['#d9b46a', '#8a5a3a', '#b5562f', '#c9a25a', '#5a4030'],
    hair: STRAIGHT,
    top: ['#7a98b8', '#f2f2ee', '#3f5d4a', '#b04a5a', '#444a5c', '#e0d2b0'],
  },
  indian: {
    skin: ['#b9794f', '#a0643e', '#c68b5e'],
    hairColor: ['#17120f', '#221a16', '#2b1d14'],
    hair: STRAIGHT,
    top: ['#e8902c', '#1f8a8a', '#c2337a', '#f2f2ee', '#3d5fa8', '#e6c23a'],
  },
  african: {
    skin: ['#6b4530', '#573624', '#7d5238'],
    hairColor: ['#141110', '#1d1614', '#2a1c14'],
    hair: ['afro', 'dreadlocks'],
    top: ['#e4572e', '#f2c14e', '#2e86ab', '#f2f2ee', '#3c8d5a', '#7b4fa3'],
  },
  arab: {
    skin: ['#d9a877', '#c99668', '#e2b88a'],
    hairColor: ['#17120f', '#241a14', '#33241a'],
    hair: ['parted', 'tousled', 'long', 'bob'],
    top: ['#f2f2ee', '#3a5a78', '#8a3b3b', '#c8b48a', '#2f4f44', '#30323a'],
  },
}
const BOTTOMS = ['#2a2d36', '#3b4a6b', '#5b5148', '#1f2a24', '#6b6f76']
const GLASSES: (Glasses | undefined)[] = ['round', 'square', undefined, undefined, undefined]

/** One person of the given origin, drawn with the given source of randomness. */
export function look(origin: Origin, random: () => number): Look {
  const pick = <T>(items: T[]): T => items[Math.floor(random() * items.length)]
  const palette = PALETTE[origin]
  const height = random()
  return {
    origin,
    skin: pick(palette.skin),
    hair: pick(palette.hair),
    hairColor: pick(palette.hairColor),
    glasses: pick(GLASSES),
    top: pick(palette.top),
    bottom: pick(BOTTOMS),
    stature: 0.88 + height * 0.24,
    // Half the crowd glances. Read from a lower digit of the height draw rather
    // than drawing again, which would shift every later figure's looks.
    glances: (height * 1000) % 1 < 0.5,
  }
}
