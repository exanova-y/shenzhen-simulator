// What the cartoon pedestrians look like: complexion, hair, glasses, clothes.

import { CHROMA } from '../chroma/gamut.ts'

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
  skin: readonly string[]
  hairColor: readonly string[]
  hair: Hair[]
  top: readonly string[]
}

// Differences are kept to complexion, hair and everyday clothes; no costume, no caricature.
const SHADES = CHROMA.crowdDemographics
const PALETTE: Record<Origin, Palette> = {
  chinese: { ...SHADES.chinese, hair: STRAIGHT },
  russian: { ...SHADES.russian, hair: STRAIGHT },
  indian: { ...SHADES.indian, hair: STRAIGHT },
  african: { ...SHADES.african, hair: ['afro', 'dreadlocks'] },
  arab: { ...SHADES.arab, hair: ['parted', 'tousled', 'long', 'bob'] },
}
const BOTTOMS = SHADES.bottoms
const GLASSES: (Glasses | undefined)[] = ['round', 'square', undefined, undefined, undefined]

/** One person of the given origin, drawn with the given source of randomness. */
export function look(origin: Origin, random: () => number): Look {
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)]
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
